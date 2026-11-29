import uuid
from datetime import datetime, timezone
from typing import List, Tuple
from netlazy.domain.models import Handshake, Profile
from netlazy.domain.repository import HandshakeRepository, ProfileRepository, UserRepository

class HandshakeNotFoundError(Exception): pass
class InvalidHandshakeStateError(Exception): pass
class UnauthorizedHandshakeActionError(Exception): pass
class OtherUserNotFoundError(Exception): pass
class OtherUserBannedError(Exception): pass


class InboxService:
    def __init__(self, handshake_repo: HandshakeRepository, profile_repo: ProfileRepository, user_repo: UserRepository):
        self._handshake_repo = handshake_repo
        self._profile_repo = profile_repo
        self._user_repo = user_repo

    async def send_handshake(
        self, sender_id: str, receiver_id: str, handshake_type: str,
        offered_contact: str = None, message: str = None
    ) -> Handshake:
        if sender_id == receiver_id:
            raise ValueError("Cannot send handshake to self")

        sender = await self._user_repo.get_by_id(sender_id)
        if not sender or sender.is_banned:
            raise UnauthorizedHandshakeActionError("Sender account is invalid or banned")

        receiver = await self._user_repo.get_by_id(receiver_id)
        if not receiver:
            raise OtherUserNotFoundError("Recipient user not found")
        if getattr(receiver, "is_banned", False):
            raise OtherUserBannedError("Recipient user is banned")

        if sender_id == receiver_id:
            raise ValueError("Cannot send handshake to self")

        if handshake_type in ("share", "exchange", "mutual") and not offered_contact:
            raise ValueError(f"offered_contact is required for handshake type '{handshake_type}'")
        if handshake_type == "demand" and offered_contact:
            raise ValueError("offered_contact must be empty for handshake type 'demand'")

        existing = await self._handshake_repo.get_between_users(sender_id, receiver_id)
        if existing:
            if existing.status == "accepted":
                raise InvalidHandshakeStateError("Handshake already accepted")
            if existing.status == "declined" and existing.receiver_id == receiver_id:
                raise InvalidHandshakeStateError("Cannot send handshake: previously declined by receiver")

            existing.sender_id = sender_id
            existing.receiver_id = receiver_id
            existing.handshake_type = handshake_type
            existing.status = "pending"
            existing.offered_contact = offered_contact
            existing.returned_contact = None
            existing.message = message
            existing.sender_deleted = False
            existing.receiver_deleted = False
            existing.is_read = False
            existing.updated_at = datetime.now(timezone.utc)
            await self._handshake_repo.update(existing)
            return existing

        h = Handshake(
            id=uuid.uuid4().hex,
            sender_id=sender_id,
            receiver_id=receiver_id,
            handshake_type=handshake_type,
            status="pending",
            offered_contact=offered_contact,
            message=message,
            created_at=datetime.now(timezone.utc),
            updated_at=datetime.now(timezone.utc)
        )
        await self._handshake_repo.create(h)
        return h

    async def resolve_handshake(self, user_id: str, handshake_id: str, status: str, returned_contact: str = None) -> Handshake:
        h = await self._handshake_repo.get_by_id(handshake_id)
        if not h:
            raise HandshakeNotFoundError("Handshake not found")
        if h.receiver_id != user_id:
            raise UnauthorizedHandshakeActionError("Only the receiver can resolve this handshake")
        if h.status != "pending":
            raise InvalidHandshakeStateError(f"Handshake is already {h.status}")

        if status == "accepted":
            if h.handshake_type in ("demand", "exchange", "mutual") and not returned_contact:
                raise ValueError(f"returned_contact is required to accept handshake type '{h.handshake_type}'")
            if h.handshake_type == "share" and returned_contact:
                raise ValueError("returned_contact should not be provided for handshake type 'share'")

        other_id = h.sender_id if h.receiver_id == user_id else h.receiver_id
        other_user = await self._user_repo.get_by_id(other_id)
        if not other_user:
            raise OtherUserNotFoundError("user account has been deleted")
        if getattr(other_user, "is_banned", False):
            raise OtherUserBannedError("user account has been banned")

        h.status = status
        if status == "accepted" and returned_contact:
            h.returned_contact = returned_contact

        if status == "declined":
            h.receiver_deleted = True

        h.is_read = False
        h.updated_at = datetime.now(timezone.utc)
        await self._handshake_repo.update(h)
        return h

    async def mark_as_read(self, user_id: str, handshake_id: str) -> Handshake:
        h = await self._handshake_repo.get_by_id(handshake_id)
        if not h:
            raise HandshakeNotFoundError("Handshake not found")
        if h.receiver_id != user_id and h.sender_id != user_id:
            raise UnauthorizedHandshakeActionError("Only participants can read this handshake")

        should_mark = (
            (h.status == "pending" and h.receiver_id == user_id) or
            (h.status in ("accepted", "declined") and h.sender_id == user_id)
        )
        if should_mark and not h.is_read:
            h.is_read = True
            h.updated_at = datetime.now(timezone.utc)
            await self._handshake_repo.update(h)
        return h

    async def get_inbox(self, user_id: str) -> List[Tuple[Handshake, Profile]]:
        handshakes = await self._handshake_repo.get_for_user(user_id)
        if not handshakes:
            return []

        other_user_ids = {h.sender_id if h.receiver_id == user_id else h.receiver_id for h in handshakes}
        active_user_ids = set(await self._user_repo.get_active_user_ids(list(other_user_ids)))

        profiles = await self._profile_repo.get_by_user_ids(list(other_user_ids))
        profile_map = {p.user_id: p for p in profiles}

        result = []
        for h in handshakes:
            other_id = h.sender_id if h.receiver_id == user_id else h.receiver_id
            if other_id not in active_user_ids:
                continue

            profile = profile_map.get(other_id) or Profile(user_id=other_id)
            result.append((h, profile))

        return result

    async def delete_handshake(self, user_id: str, handshake_id: str) -> None:
        h = await self._handshake_repo.get_by_id(handshake_id)
        if not h:
            raise HandshakeNotFoundError("Handshake not found")
        if h.sender_id != user_id and h.receiver_id != user_id:
            raise UnauthorizedHandshakeActionError("Only participants can delete this handshake")

        if (
            h.status == "pending"
            and h.sender_id == user_id
            and h.handshake_type in ("exchange", "demand", "mutual")
        ):
            raise InvalidHandshakeStateError("Cannot revoke a pending request that requires a response")

        if h.sender_id == user_id:
            h.sender_deleted = True
        else:
            h.receiver_deleted = True

        # A refusal stays in the database even after both people hide it.
        # Deleting the row let the sender create the same request again.
        if h.status == "declined":
            await self._handshake_repo.update(h)
            return

        if h.sender_deleted and h.receiver_deleted:
            await self._handshake_repo.delete(handshake_id)
        else:
            await self._handshake_repo.update(h)

    async def delete_user_handshakes(self, user_id: str) -> None:
        await self._handshake_repo.delete_for_user(user_id)