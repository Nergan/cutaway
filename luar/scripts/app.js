const LANGS = ["en", "ru", "pt", "zh", "ja", "ko"];
const LABELS = { en: "en", ru: "ru", pt: "pt", zh: "中文", ja: "日本語", ko: "한국어" };
const RELEASES = "https://api.github.com/repos/Nergan/luar/releases/latest";
const FALLBACK = "https://github.com/Nergan/luar/releases/latest";
const KIND_KEYS = ["kind_notes", "kind_photos", "kind_videos", "kind_voice", "kind_circles", "kind_files"];

const COPY = {
    en: {
        kicker: "A messenger for two phones",
        lede: "Two phones keep one pad. Every note spends those bytes once.",
        download: "Download for Android",
        latest: "Latest release",
        looking: "Looking up the latest release",
        meta_meet: "Meet in person",
        meta_pad: "Spend the pad",
        meta_week: "Wait a week",
        fresh_sheet: "An unused sheet",
        fresh_note: "Sixty-four unused cells. Nothing has been spent yet.",
        meet_title: "You meet in person",
        asks: "Asks",
        accepts: "Accepts",
        meet_body: "One phone picks the other from the nearby list and asks. The other accepts or declines. Both then choose the same amount of luarzinho. The phone that asked builds the pad and sends it over bluetooth. The chat opens only after both phones hold the same bytes.",
        meet_step_1: "Find the other phone nearby.",
        meet_step_2: "Agree on the same stock of luarzinho.",
        meet_step_3: "Pass the pad over bluetooth, then open the chat.",
        meet_caption: "The pad travels once, from the phone that asked.",
        lock_title: "How the lock works",
        lock_body: "A one-time pad hides a note by mixing it with unused random bytes. Each byte of the note meets one byte of the pad. What leaves the phone looks like noise. The other phone holds the same pad, mixes the noise back, and reads the note.",
        lock_spent: "Those pad bytes are then spent. They cannot hide a second note. That is why the stock only goes down, and why the app shows the cost before you send.",
        lab: "A small mixing table",
        try_note: "Try a short note",
        mix: "Each sealed square is the note mixed with the pad.",
        note: "Note",
        pad: "Pad",
        sealed: "Sealed",
        mail_title: "The mailbox waits a week",
        mail_body: "A sealed copy waits until the other phone picks it up, or for seven days. The mailbox cannot read the note and cannot prove who wrote it. A note arrives only if both phones come online within a week of each other.",
        mail_caption: "One held day sits inside the seven.",
        phone_title: "What the phone can send",
        phone_body: "Notes, photos, videos, voice messages, circles, and files. The stock is counted one byte at a time and shown in the chat. Android 7 or newer. The app can also offer the next release by itself.",
        kind_notes: "Notes",
        kind_photos: "Photos",
        kind_videos: "Videos",
        kind_voice: "Voice messages",
        kind_circles: "Circles",
        kind_files: "Files",
        spent_sheet: "A sheet after notes",
        spent_note: "Spent cells stay empty. The stock does not grow back.",
        source: "Source on GitHub",
        foot: "Two phones. One pad. Each byte is used once.",
        language: "Language",
    },
    ru: {
        kicker: "Мессенджер для двух телефонов",
        lede: "Два телефона держат один блокнот. Каждая записка тратит эти байты один раз.",
        download: "Скачать для Android",
        latest: "Последний релиз",
        looking: "Ищу последний релиз",
        meta_meet: "Встреча лично",
        meta_pad: "Трата блокнота",
        meta_week: "Ожидание недели",
        fresh_sheet: "Чистый лист",
        fresh_note: "Шестьдесят четыре свободные клетки. Пока ничего не потрачено.",
        meet_title: "Вы встречаетесь лично",
        asks: "Просит",
        accepts: "Принимает",
        meet_body: "Один телефон выбирает другой в списке рядом и отправляет просьбу. Второй принимает или отказывается. Затем оба выбирают один и тот же объём luarzinho. Телефон, который просил, собирает блокнот и передаёт его по bluetooth. Чат открывается только когда у обоих одни и те же байты.",
        meet_step_1: "Найдите второй телефон рядом.",
        meet_step_2: "Договоритесь об одном запасе luarzinho.",
        meet_step_3: "Передайте блокнот по bluetooth и откройте чат.",
        meet_caption: "Блокнот уходит один раз, с телефона, который просил.",
        lock_title: "Как устроен замок",
        lock_body: "Одноразовый блокнот прячет записку, смешивая её с ещё не потраченными случайными байтами. Каждый байт записки встречается с одним байтом блокнота. С телефона уходит шум. Второй телефон держит тот же блокнот, смешивает шум обратно и читает записку.",
        lock_spent: "Эти байты блокнота после этого потрачены. Ими уже нельзя спрятать вторую записку. Поэтому запас только уменьшается, и поэтому приложение показывает цену до отправки.",
        lab: "Небольшой стол для смешивания",
        try_note: "Попробуйте короткую записку",
        mix: "Каждый закрытый квадрат — это записка, смешанная с блокнотом.",
        note: "Записка",
        pad: "Блокнот",
        sealed: "Закрыто",
        mail_title: "Почта ждёт неделю",
        mail_body: "Закрытая копия ждёт, пока второй телефон её заберёт, или семь дней. Почта не может прочитать записку и не может доказать, кто её написал. Записка доходит, только если оба телефона выходят в сеть не больше чем через неделю друг после друга.",
        mail_caption: "Один занятый день стоит внутри семи.",
        phone_title: "Что умеет телефон",
        phone_body: "Записки, фото, видео, голосовые, кружки и файлы. Запас считается по одному байту и виден в чате. Android 7 или новее. Приложение само может предложить следующий релиз.",
        kind_notes: "Записки",
        kind_photos: "Фото",
        kind_videos: "Видео",
        kind_voice: "Голосовые",
        kind_circles: "Кружки",
        kind_files: "Файлы",
        spent_sheet: "Лист после записок",
        spent_note: "Потраченные клетки остаются пустыми. Запас не возвращается.",
        source: "Исходники на GitHub",
        foot: "Два телефона. Один блокнот. Каждый байт используется один раз.",
        language: "Язык",
    },
    pt: {
        kicker: "Um mensageiro para dois telefones",
        lede: "Dois telefones guardam o mesmo bloco. Cada nota gasta esses bytes uma vez.",
        download: "Baixar para Android",
        latest: "Último lançamento",
        looking: "Procurando o último lançamento",
        meta_meet: "Encontro pessoal",
        meta_pad: "Gasto do bloco",
        meta_week: "Espera de uma semana",
        fresh_sheet: "Uma folha intacta",
        fresh_note: "Sessenta e quatro células livres. Nada foi gasto ainda.",
        meet_title: "Vocês se encontram pessoalmente",
        asks: "Pede",
        accepts: "Aceita",
        meet_body: "Um telefone escolhe o outro na lista próxima e pede. O outro aceita ou recusa. Os dois escolhem a mesma quantidade de luarzinho. O telefone que pediu monta o bloco e o envia por bluetooth. O chat só abre depois que os dois têm os mesmos bytes.",
        meet_step_1: "Encontre o outro telefone por perto.",
        meet_step_2: "Combinem o mesmo estoque de luarzinho.",
        meet_step_3: "Passe o bloco por bluetooth e abra o chat.",
        meet_caption: "O bloco viaja uma vez, a partir do telefone que pediu.",
        lock_title: "Como o cadeado funciona",
        lock_body: "Um bloco de uso único esconde a nota misturando-a com bytes aleatórios ainda livres. Cada byte da nota encontra um byte do bloco. O que sai do telefone parece ruído. O outro telefone tem o mesmo bloco, desfaz a mistura e lê a nota.",
        lock_spent: "Esses bytes do bloco ficam gastos. Eles não podem esconder uma segunda nota. Por isso o estoque só diminui, e por isso o aplicativo mostra o custo antes do envio.",
        lab: "Uma pequena mesa de mistura",
        try_note: "Experimente uma nota curta",
        mix: "Cada quadrado fechado é a nota misturada com o bloco.",
        note: "Nota",
        pad: "Bloco",
        sealed: "Fechado",
        mail_title: "A caixa espera uma semana",
        mail_body: "Uma cópia fechada espera até o outro telefone buscá-la, ou por sete dias. A caixa não lê a nota e não prova quem a escreveu. A nota chega só se os dois telefones ficarem online com no máximo uma semana de diferença.",
        mail_caption: "Um dia ocupado fica dentro dos sete.",
        phone_title: "O que o telefone envia",
        phone_body: "Notas, fotos, vídeos, mensagens de voz, círculos e arquivos. O estoque é contado byte a byte e aparece no chat. Android 7 ou mais novo. O aplicativo também pode oferecer o próximo lançamento sozinho.",
        kind_notes: "Notas",
        kind_photos: "Fotos",
        kind_videos: "Vídeos",
        kind_voice: "Mensagens de voz",
        kind_circles: "Círculos",
        kind_files: "Arquivos",
        spent_sheet: "Uma folha depois das notas",
        spent_note: "As células gastas ficam vazias. O estoque não volta.",
        source: "Código no GitHub",
        foot: "Dois telefones. Um bloco. Cada byte é usado uma vez.",
        language: "Idioma",
    },
    zh: {
        kicker: "给两部手机用的信使",
        lede: "两部手机共用一本一次一密。每条笔记只用掉这些字节一次。",
        download: "下载 Android 版",
        latest: "最新版本",
        looking: "正在查找最新版本",
        meta_meet: "当面见面",
        meta_pad: "用掉密码本",
        meta_week: "等待一周",
        fresh_sheet: "尚未使用的一页",
        fresh_note: "六十四格都还空着。现在还没有花掉任何一格。",
        meet_title: "你们当面见面",
        asks: "发起",
        accepts: "接受",
        meet_body: "一部手机在附近列表里选中另一部并发出请求。另一部接受或拒绝。然后双方选定同样多的 luarzinho。发起的那部生成这本密码本，并通过 bluetooth 送过去。只有两部手机拿到同一串字节之后，聊天才会打开。",
        meet_step_1: "在附近找到另一部手机。",
        meet_step_2: "约定同样多的 luarzinho。",
        meet_step_3: "用 bluetooth 交出密码本，然后打开聊天。",
        meet_caption: "密码本只走一次，从发起的那部手机出发。",
        lock_title: "锁是怎样工作的",
        lock_body: "一次一密把笔记和尚未用过的随机字节混在一起。笔记的每一个字节对上密码本的一个字节。离开手机的内容看起来像噪声。另一部手机拿着同一本密码本，把噪声混回去，就能读出笔记。",
        lock_spent: "这些密码本字节随后就被用掉，不能再藏第二条笔记。所以存量只会减少，应用也会在发送前显示花费。",
        lab: "一张小小的混合桌",
        try_note: "试一条短笔记",
        mix: "每一个封好的格子，都是笔记和密码本混在一起。",
        note: "笔记",
        pad: "密码本",
        sealed: "封好",
        mail_title: "信箱会等一周",
        mail_body: "封好的副本会等到另一部手机取走，或者保存七天。信箱读不到笔记，也不能证明是谁写的。只有两部手机上线时间相差不超过一周，笔记才会到达。",
        mail_caption: "七天之中有一天被占住。",
        phone_title: "手机能发送什么",
        phone_body: "笔记、照片、视频、语音、圆形短片和文件。存量按字节计算，并显示在聊天里。需要 Android 7 或更新。应用自己也可以提示下一个版本。",
        kind_notes: "笔记",
        kind_photos: "照片",
        kind_videos: "视频",
        kind_voice: "语音",
        kind_circles: "圆形短片",
        kind_files: "文件",
        spent_sheet: "写过笔记之后的一页",
        spent_note: "用过的格子保持空白。存量不会再涨回来。",
        source: "GitHub 上的源码",
        foot: "两部手机。一本密码本。每个字节只用一次。",
        language: "语言",
    },
    ja: {
        kicker: "ふたつの電話のためのメッセンジャー",
        lede: "ふたつの電話がひとつの使い捨てパッドを持ちます。メモはそのバイトを一度だけ使います。",
        download: "Android 版をダウンロード",
        latest: "最新リリース",
        looking: "最新リリースを探しています",
        meta_meet: "直接会う",
        meta_pad: "パッドを使う",
        meta_week: "一週間待つ",
        fresh_sheet: "まだ使っていない一枚",
        fresh_note: "六十四のマスが残っています。まだ何も使っていません。",
        meet_title: "直接会って始めます",
        asks: "頼む",
        accepts: "受ける",
        meet_body: "一方の電話が近くの一覧から相手を選び、頼みます。もう一方は受けるか断ります。そのあと二人は同じ量の luarzinho を選びます。頼んだ電話がパッドを作り、bluetooth で渡します。両方の電話が同じバイトを持ってから、チャットが開きます。",
        meet_step_1: "近くのもう一方の電話を見つけます。",
        meet_step_2: "同じ量の luarzinho を決めます。",
        meet_step_3: "bluetooth でパッドを渡し、チャットを開きます。",
        meet_caption: "パッドは一度だけ、頼んだ電話から渡ります。",
        lock_title: "錠の仕組み",
        lock_body: "ワンタイムパッドは、まだ使っていない乱数のバイトとメモを混ぜて隠します。メモの各バイトがパッドの一つのバイトと出会います。電話から出るものは雑音に見えます。相手の電話は同じパッドを持ち、雑音を戻してメモを読みます。",
        lock_spent: "そのパッドのバイトはそこで使い切られます。二通目を隠すことはできません。だから残りは減る一方で、送る前にアプリが費用を示します。",
        lab: "小さな混ぜ台",
        try_note: "短いメモを試す",
        mix: "封をしたマスは、メモとパッドを混ぜたものです。",
        note: "メモ",
        pad: "パッド",
        sealed: "封をした結果",
        mail_title: "郵便受けは一週間待ちます",
        mail_body: "封をした写しは、相手の電話が受け取るまで、または七日のあいだ置かれます。郵便受けはメモを読めず、誰が書いたかも証明できません。両方の電話が互いの一週間以内にオンラインになったときだけ、メモは届きます。",
        mail_caption: "七日のうち一日が埋まっています。",
        phone_title: "電話が送れるもの",
        phone_body: "メモ、写真、動画、音声、丸い動画、ファイル。残りは一バイトずつ数え、チャットに出ます。Android 7 以降。アプリ自身が次のリリースを知らせることもできます。",
        kind_notes: "メモ",
        kind_photos: "写真",
        kind_videos: "動画",
        kind_voice: "音声",
        kind_circles: "丸い動画",
        kind_files: "ファイル",
        spent_sheet: "メモのあとの一枚",
        spent_note: "使ったマスは空のままです。残りは戻りません。",
        source: "GitHub のソース",
        foot: "ふたつの電話。ひとつのパッド。各バイトは一度だけ使います。",
        language: "言語",
    },
    ko: {
        kicker: "두 대의 전화를 위한 메신저",
        lede: "두 전화가 하나의 일회용 패드를 지킵니다. 쪽지마다 그 바이트를 한 번만 씁니다.",
        download: "Android용 내려받기",
        latest: "최신 릴리스",
        looking: "최신 릴리스를 찾는 중",
        meta_meet: "직접 만나기",
        meta_pad: "패드 쓰기",
        meta_week: "일주일 기다리기",
        fresh_sheet: "아직 쓰지 않은 한 장",
        fresh_note: "예순네 칸이 남아 있습니다. 아직 아무것도 쓰지 않았습니다.",
        meet_title: "직접 만나서 시작합니다",
        asks: "요청",
        accepts: "수락",
        meet_body: "한 전화가 근처 목록에서 다른 전화를 고르고 요청합니다. 다른 전화는 받거나 거절합니다. 그다음 둘은 같은 양의 luarzinho를 고릅니다. 요청한 전화가 패드를 만들고 블루투스로 보냅니다. 두 전화가 같은 바이트를 가진 뒤에야 대화가 열립니다.",
        meet_step_1: "근처의 다른 전화를 찾습니다.",
        meet_step_2: "같은 양의 luarzinho를 정합니다.",
        meet_step_3: "블루투스로 패드를 넘기고 대화를 엽니다.",
        meet_caption: "패드는 한 번만, 요청한 전화에서 건너갑니다.",
        lock_title: "잠금이 일하는 방식",
        lock_body: "일회용 패드는 아직 쓰지 않은 무작위 바이트와 쪽지를 섞어 숨깁니다. 쪽지의 각 바이트가 패드의 한 바이트와 만납니다. 전화를 떠나는 내용은 잡음처럼 보입니다. 다른 전화는 같은 패드를 가지고 잡음을 되돌린 뒤 쪽지를 읽습니다.",
        lock_spent: "그 패드 바이트는 그다음에 쓰입니다. 두 번째 쪽지를 숨길 수 없습니다. 그래서 남은 양은 줄기만 하고, 앱은 보내기 전에 비용을 보여 줍니다.",
        lab: "작은 혼합 탁자",
        try_note: "짧은 쪽지를 시험해 보세요",
        mix: "봉인된 칸마다 쪽지와 패드가 섞여 있습니다.",
        note: "쪽지",
        pad: "패드",
        sealed: "봉인",
        mail_title: "우편함은 일주일을 기다립니다",
        mail_body: "봉인된 사본은 다른 전화가 가져갈 때까지, 또는 이레 동안 남습니다. 우편함은 쪽지를 읽지 못하고, 누가 썼는지도 증명하지 못합니다. 두 전화가 서로 일주일 안에 온라인일 때만 쪽지가 도착합니다.",
        mail_caption: "이레 가운데 하루가 잡혀 있습니다.",
        phone_title: "전화가 보낼 수 있는 것",
        phone_body: "쪽지, 사진, 영상, 음성, 원형 영상, 파일. 남은 양은 한 바이트씩 세어 대화에 보입니다. Android 7 이상. 앱이 다음 릴리스를 스스로 알려 줄 수도 있습니다.",
        kind_notes: "쪽지",
        kind_photos: "사진",
        kind_videos: "영상",
        kind_voice: "음성",
        kind_circles: "원형 영상",
        kind_files: "파일",
        spent_sheet: "쪽지를 쓴 뒤의 한 장",
        spent_note: "쓴 칸은 빈 채로 남습니다. 남은 양은 다시 늘지 않습니다.",
        source: "GitHub의 소스",
        foot: "두 전화. 하나의 패드. 각 바이트는 한 번만 씁니다.",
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
    fillKinds(copy);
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

function fillWeek() {
    const week = document.getElementById("week");
    if (!week) return;
    week.replaceChildren();
    for (let i = 1; i <= 7; i += 1) {
        const day = document.createElement("span");
        if (i === 4) day.className = "held";
        day.textContent = String(i);
        week.appendChild(day);
    }
}

function fillKinds(copy) {
    const list = document.getElementById("kinds");
    if (!list) return;
    list.replaceChildren();
    KIND_KEYS.forEach((key) => {
        const item = document.createElement("li");
        item.textContent = copy[key];
        list.appendChild(item);
    });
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
fillWeek();
applyLang(currentLang());
spendPad();
document.getElementById("xor-input").addEventListener("input", paintXor);
document.getElementById("xor-form").addEventListener("submit", (event) => event.preventDefault());
window.addEventListener("scroll", spendPad, { passive: true });
window.addEventListener("resize", spendPad);
