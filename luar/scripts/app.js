const LANGS = ["en", "ru", "pt", "zh", "ja", "ko"];
const LABELS = { en: "en", ru: "ru", pt: "pt", zh: "中文", ja: "日本語", ko: "한국어" };
const RELEASES = "https://api.github.com/repos/Nergan/luar/releases/latest";
const FALLBACK = "https://github.com/Nergan/luar/releases/latest";

const COPY = {
    en: {
        kicker: "a messenger for two phones",
        lede: "two phones keep one pad. every note spends those bytes once.",
        download: "download for android",
        latest: "latest release",
        looking: "looking up the latest release",
        meet_title: "you meet in person",
        asks: "asks",
        accepts: "accepts",
        meet_body: "one phone picks the other from the nearby list and asks. the other accepts or declines. both then choose the same amount of luarzinho. the phone that asked builds the pad and sends it over bluetooth. the chat opens only after both phones hold the same bytes.",
        lock_title: "how the lock works",
        lock_body: "a one-time pad hides a note by mixing it with unused random bytes. each byte of the note meets one byte of the pad. what leaves the phone looks like noise. the other phone holds the same pad, mixes the noise back, and reads the note.",
        lock_spent: "those pad bytes are then spent. they cannot hide a second note. that is why the stock only goes down, and why the app shows the cost before you send.",
        try_note: "try a short note",
        mix: "each sealed square is the note mixed with the pad.",
        note: "note",
        pad: "pad",
        sealed: "sealed",
        mail_title: "the mailbox waits a week",
        mail_body: "a sealed copy waits until the other phone picks it up, or for seven days. the mailbox cannot read the note and cannot prove who wrote it. a note arrives only if both phones come online within a week of each other.",
        phone_title: "what the phone can send",
        phone_body: "notes, photos, videos, voice messages, circles, and files. the stock is counted one byte at a time and shown in the chat. android 7 or newer. the app can also offer the next release by itself.",
        source: "source on github",
        language: "language",
    },
    ru: {
        kicker: "мессенджер для двух телефонов",
        lede: "два телефона держат один блокнот. каждая записка тратит эти байты один раз.",
        download: "скачать для android",
        latest: "последний релиз",
        looking: "ищу последний релиз",
        meet_title: "вы встречаетесь лично",
        asks: "просит",
        accepts: "принимает",
        meet_body: "один телефон выбирает другой в списке рядом и отправляет просьбу. второй принимает или отказывается. затем оба выбирают один и тот же объём luarzinho. телефон, который просил, собирает блокнот и передаёт его по bluetooth. чат открывается только когда у обоих одни и те же байты.",
        lock_title: "как устроен замок",
        lock_body: "одноразовый блокнот прячет записку, смешивая её с ещё не потраченными случайными байтами. каждый байт записки встречается с одним байтом блокнота. с телефона уходит шум. второй телефон держит тот же блокнот, смешивает шум обратно и читает записку.",
        lock_spent: "эти байты блокнота после этого потрачены. ими уже нельзя спрятать вторую записку. поэтому запас только уменьшается, и поэтому приложение показывает цену до отправки.",
        try_note: "попробуйте короткую записку",
        mix: "каждый закрытый квадрат — это записка, смешанная с блокнотом.",
        note: "записка",
        pad: "блокнот",
        sealed: "закрыто",
        mail_title: "почта ждёт неделю",
        mail_body: "закрытая копия ждёт, пока второй телефон её заберёт, или семь дней. почта не может прочитать записку и не может доказать, кто её написал. записка доходит, только если оба телефона выходят в сеть не больше чем через неделю друг после друга.",
        phone_title: "что умеет телефон",
        phone_body: "записки, фото, видео, голосовые, кружки и файлы. запас считается по одному байту и виден в чате. android 7 или новее. приложение само может предложить следующий релиз.",
        source: "исходники на github",
        language: "язык",
    },
    pt: {
        kicker: "um mensageiro para dois telefones",
        lede: "dois telefones guardam o mesmo bloco. cada nota gasta esses bytes uma vez.",
        download: "baixar para android",
        latest: "último lançamento",
        looking: "procurando o último lançamento",
        meet_title: "vocês se encontram pessoalmente",
        asks: "pede",
        accepts: "aceita",
        meet_body: "um telefone escolhe o outro na lista próxima e pede. o outro aceita ou recusa. os dois escolhem a mesma quantidade de luarzinho. o telefone que pediu monta o bloco e o envia por bluetooth. o chat só abre depois que os dois têm os mesmos bytes.",
        lock_title: "como o cadeado funciona",
        lock_body: "um bloco de uso único esconde a nota misturando-a com bytes aleatórios ainda livres. cada byte da nota encontra um byte do bloco. o que sai do telefone parece ruído. o outro telefone tem o mesmo bloco, desfaz a mistura e lê a nota.",
        lock_spent: "esses bytes do bloco ficam gastos. eles não podem esconder uma segunda nota. por isso o estoque só diminui, e por isso o aplicativo mostra o custo antes do envio.",
        try_note: "experimente uma nota curta",
        mix: "cada quadrado fechado é a nota misturada com o bloco.",
        note: "nota",
        pad: "bloco",
        sealed: "fechado",
        mail_title: "a caixa espera uma semana",
        mail_body: "uma cópia fechada espera até o outro telefone buscá-la, ou por sete dias. a caixa não lê a nota e não prova quem a escreveu. a nota chega só se os dois telefones ficarem online com no máximo uma semana de diferença.",
        phone_title: "o que o telefone envia",
        phone_body: "notas, fotos, vídeos, mensagens de voz, círculos e arquivos. o estoque é contado byte a byte e aparece no chat. android 7 ou mais novo. o aplicativo também pode oferecer o próximo lançamento sozinho.",
        source: "código no github",
        language: "idioma",
    },
    zh: {
        kicker: "给两部手机用的信使",
        lede: "两部手机共用一本一次一密。每条笔记只用掉这些字节一次。",
        download: "下载 android 版",
        latest: "最新版本",
        looking: "正在查找最新版本",
        meet_title: "你们当面见面",
        asks: "发起",
        accepts: "接受",
        meet_body: "一部手机在附近列表里选中另一部并发出请求。另一部接受或拒绝。然后双方选定同样多的 luarzinho。发起的那部生成这本密码本，并通过蓝牙送过去。只有两部手机拿到同一串字节之后，聊天才会打开。",
        lock_title: "锁是怎样工作的",
        lock_body: "一次一密把笔记和尚未用过的随机字节混在一起。笔记的每一个字节对上密码本的一个字节。离开手机的内容看起来像噪声。另一部手机拿着同一本密码本，把噪声混回去，就能读出笔记。",
        lock_spent: "这些密码本字节随后就被用掉，不能再藏第二条笔记。所以存量只会减少，应用也会在发送前显示花费。",
        try_note: "试一条短笔记",
        mix: "每一个封好的格子，都是笔记和密码本混在一起。",
        note: "笔记",
        pad: "密码本",
        sealed: "封好",
        mail_title: "信箱会等一周",
        mail_body: "封好的副本会等到另一部手机取走，或者保存七天。信箱读不到笔记，也不能证明是谁写的。只有两部手机上线时间相差不超过一周，笔记才会到达。",
        phone_title: "手机能发送什么",
        phone_body: "笔记、照片、视频、语音、圆形短片和文件。存量按字节计算，并显示在聊天里。需要 android 7 或更新。应用自己也可以提示下一个版本。",
        source: "github 上的源码",
        language: "语言",
    },
    ja: {
        kicker: "ふたつの電話のためのメッセンジャー",
        lede: "ふたつの電話がひとつの使い捨てパッドを持ちます。メモはそのバイトを一度だけ使います。",
        download: "android 版をダウンロード",
        latest: "最新リリース",
        looking: "最新リリースを探しています",
        meet_title: "直接会って始めます",
        asks: "頼む",
        accepts: "受ける",
        meet_body: "一方の電話が近くの一覧から相手を選び、頼みます。もう一方は受けるか断ります。そのあと二人は同じ量の luarzinho を選びます。頼んだ電話がパッドを作り、bluetooth で渡します。両方の電話が同じバイトを持ってから、チャットが開きます。",
        lock_title: "錠の仕組み",
        lock_body: "ワンタイムパッドは、まだ使っていない乱数のバイトとメモを混ぜて隠します。メモの各バイトがパッドの一つのバイトと出会います。電話から出るものは雑音に見えます。相手の電話は同じパッドを持ち、雑音を戻してメモを読みます。",
        lock_spent: "そのパッドのバイトはそこで使い切られます。二通目を隠すことはできません。だから残りは減る一方で、送る前にアプリが費用を示します。",
        try_note: "短いメモを試す",
        mix: "封をしたマスは、メモとパッドを混ぜたものです。",
        note: "メモ",
        pad: "パッド",
        sealed: "封をした結果",
        mail_title: "郵便受けは一週間待ちます",
        mail_body: "封をした写しは、相手の電話が受け取るまで、または七日のあいだ置かれます。郵便受けはメモを読めず、誰が書いたかも証明できません。両方の電話が互いの一週間以内にオンラインになったときだけ、メモは届きます。",
        phone_title: "電話が送れるもの",
        phone_body: "メモ、写真、動画、音声、丸い動画、ファイル。残りは一バイトずつ数え、チャットに出ます。android 7 以降。アプリ自身が次のリリースを知らせることもできます。",
        source: "github のソース",
        language: "言語",
    },
    ko: {
        kicker: "두 대의 전화를 위한 메신저",
        lede: "두 전화가 하나의 일회용 패드를 지킵니다. 쪽지마다 그 바이트를 한 번만 씁니다.",
        download: "android용 내려받기",
        latest: "최신 릴리스",
        looking: "최신 릴리스를 찾는 중",
        meet_title: "직접 만나서 시작합니다",
        asks: "요청",
        accepts: "수락",
        meet_body: "한 전화가 근처 목록에서 다른 전화를 고르고 요청합니다. 다른 전화는 받거나 거절합니다. 그다음 둘은 같은 양의 luarzinho를 고릅니다. 요청한 전화가 패드를 만들고 블루투스로 보냅니다. 두 전화가 같은 바이트를 가진 뒤에야 대화가 열립니다.",
        lock_title: "잠금이 일하는 방식",
        lock_body: "일회용 패드는 아직 쓰지 않은 무작위 바이트와 쪽지를 섞어 숨깁니다. 쪽지의 각 바이트가 패드의 한 바이트와 만납니다. 전화를 떠나는 내용은 잡음처럼 보입니다. 다른 전화는 같은 패드를 가지고 잡음을 되돌린 뒤 쪽지를 읽습니다.",
        lock_spent: "그 패드 바이트는 그다음에 쓰입니다. 두 번째 쪽지를 숨길 수 없습니다. 그래서 남은 양은 줄기만 하고, 앱은 보내기 전에 비용을 보여 줍니다.",
        try_note: "짧은 쪽지를 시험해 보세요",
        mix: "봉인된 칸마다 쪽지와 패드가 섞여 있습니다.",
        note: "쪽지",
        pad: "패드",
        sealed: "봉인",
        mail_title: "우편함은 일주일을 기다립니다",
        mail_body: "봉인된 사본은 다른 전화가 가져갈 때까지, 또는 이레 동안 남습니다. 우편함은 쪽지를 읽지 못하고, 누가 썼는지도 증명하지 못합니다. 두 전화가 서로 일주일 안에 온라인일 때만 쪽지가 도착합니다.",
        phone_title: "전화가 보낼 수 있는 것",
        phone_body: "쪽지, 사진, 영상, 음성, 원형 영상, 파일. 남은 양은 한 바이트씩 세어 대화에 보입니다. android 7 이상. 앱이 다음 릴리스를 스스로 알려 줄 수도 있습니다.",
        source: "github의 소스",
        language: "언어",
    },
};

function currentLang() {
    const saved = localStorage.getItem("luar-lang");
    return LANGS.includes(saved) ? saved : "en";
}

function applyLang(lang) {
    const copy = COPY[lang] || COPY.en;
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-i18n]").forEach((node) => {
        const key = node.getAttribute("data-i18n");
        if (copy[key]) node.textContent = copy[key];
    });
    const nav = document.getElementById("langs");
    nav.setAttribute("aria-label", copy.language);
    nav.querySelectorAll("button").forEach((button) => {
        button.setAttribute("aria-pressed", button.dataset.lang === lang ? "true" : "false");
    });
    localStorage.setItem("luar-lang", lang);
    paintXor();
    loadRelease();
}

function buildLangs() {
    const nav = document.getElementById("langs");
    LANGS.forEach((lang) => {
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.lang = lang;
        button.textContent = LABELS[lang];
        button.addEventListener("click", () => applyLang(lang));
        nav.appendChild(button);
    });
}

function hexByte(value) {
    return value.toString(16).padStart(2, "0");
}

function glyph(value) {
    return value >= 32 && value < 127 ? String.fromCharCode(value) : "·";
}

function paintBytes(node, bytes, showGlyph) {
    node.replaceChildren();
    Array.from(bytes).forEach((value) => {
        const cell = document.createElement("span");
        cell.className = "byte";
        if (showGlyph) {
            const mark = document.createElement("span");
            mark.className = "glyph";
            mark.textContent = glyph(value);
            cell.appendChild(mark);
        }
        const code = document.createElement("span");
        code.className = "hex";
        code.textContent = hexByte(value);
        cell.appendChild(code);
        node.appendChild(cell);
    });
}

let demoPad = null;

function paintXor() {
    const input = document.getElementById("xor-input");
    const noteNode = document.getElementById("xor-note");
    const padNode = document.getElementById("xor-pad");
    const sealedNode = document.getElementById("xor-sealed");
    if (!input || !noteNode || !padNode || !sealedNode) return;
    const note = new TextEncoder().encode(input.value || " ");
    if (!demoPad || demoPad.length < note.length) {
        demoPad = new Uint8Array(Math.max(48, note.length));
        crypto.getRandomValues(demoPad);
    }
    const pad = demoPad.slice(0, note.length);
    const sealed = note.map((value, index) => value ^ pad[index]);
    paintBytes(noteNode, note, true);
    paintBytes(padNode, pad, false);
    paintBytes(sealedNode, sealed, false);
}

function fillSheet(id, spentEvery) {
    const sheet = document.getElementById(id);
    if (!sheet) return;
    sheet.replaceChildren();
    for (let i = 0; i < 64; i += 1) {
        const cell = document.createElement("span");
        if (spentEvery && i % spentEvery === 0) cell.className = "spent";
        sheet.appendChild(cell);
    }
}

function fillMeetPad() {
    const pad = document.getElementById("meet-pad");
    if (!pad) return;
    pad.replaceChildren();
    for (let i = 0; i < 12; i += 1) {
        pad.appendChild(document.createElement("span"));
    }
}

function buildPad() {
    const rail = document.getElementById("pad-rail");
    for (let i = 0; i < 18; i += 1) {
        const cell = document.createElement("span");
        cell.className = "pad-cell";
        rail.appendChild(cell);
    }
}

function spendPad() {
    const cells = Array.from(document.querySelectorAll(".pad-cell"));
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const progress = max <= 0 ? 0 : window.scrollY / max;
    const spent = Math.round(progress * cells.length);
    cells.forEach((cell, index) => cell.classList.toggle("spent", index < spent));
}

let release = null;

function showRelease(state) {
    const metas = [document.getElementById("download-meta"), document.getElementById("download-meta-end")];
    const links = [document.getElementById("download"), document.getElementById("download-end")];
    const lang = currentLang();
    links.forEach((node) => {
        if (node) node.href = state.href;
    });
    metas.forEach((node) => {
        if (node) node.textContent = state.version || COPY[lang][state.label];
    });
}

async function loadRelease() {
    if (release) {
        showRelease(release);
        return;
    }
    showRelease({ href: FALLBACK, version: "", label: "looking" });
    try {
        const response = await fetch(RELEASES, { headers: { Accept: "application/vnd.github+json" } });
        if (!response.ok) throw new Error("release");
        const data = await response.json();
        const asset = (data.assets || []).find((item) => String(item.name || "").endsWith(".apk"));
        release = {
            href: asset && asset.browser_download_url ? asset.browser_download_url : FALLBACK,
            version: String(data.tag_name || "").replace(/^v/, ""),
            label: "latest",
        };
        showRelease(release);
    } catch (_) {
        release = { href: FALLBACK, version: "", label: "latest" };
        showRelease(release);
    }
}

buildLangs();
buildPad();
fillSheet("hero-sheet", 0);
fillSheet("spent-sheet", 2);
fillMeetPad();
applyLang(currentLang());
spendPad();
document.getElementById("xor-input").addEventListener("input", paintXor);
document.getElementById("xor-form").addEventListener("submit", (event) => event.preventDefault());
window.addEventListener("scroll", spendPad, { passive: true });
window.addEventListener("resize", spendPad);
