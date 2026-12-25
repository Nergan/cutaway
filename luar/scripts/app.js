const LANGS = ["en", "ru", "pt", "zh", "ja", "ko"];
const LABELS = { en: "en", ru: "ru", pt: "pt", zh: "中文", ja: "日本語", ko: "한국어" };
const RELEASES = "https://api.github.com/repos/Nergan/luar/releases/latest";
const FALLBACK = "https://github.com/Nergan/luar/releases/latest";
const KIND_KEYS = ["kind_notes", "kind_photos", "kind_videos", "kind_voice", "kind_circles", "kind_files"];

const COPY = {
    en: {
        kicker: "A messenger for two phones",
        headline: "Messages only the other phone can read",
        lede: "Meet nearby, share a one-time pad over Bluetooth, and write. Notes, photos, and voice stay between those two phones.",
        download: "Download for Android",
        latest: "Latest release",
        looking: "Looking up the latest release",
        meta_account: "No account",
        meta_meet: "Meet nearby",
        meta_android: "Android 7 or newer",
        fresh_sheet: "A full pad, ready for the first note",
        fresh_note: "The chat starts with a stock of unused bytes. Each send spends some of them.",
        meet_title: "Start a chat with someone beside you",
        asks: "Asks",
        accepts: "Accepts",
        meet_body: "luar does not ask for a phone number or an account. One phone finds the other nearby and asks. The other accepts, both choose the same stock, and the pad travels once over Bluetooth. The chat opens only after both phones hold the same bytes.",
        meet_step_1: "Open the nearby list and pick the other phone.",
        meet_step_2: "Accept the request and choose the same stock.",
        meet_step_3: "Wait until both phones have the pad, then write.",
        meet_caption: "The pad is handed over once, while you are together.",
        lock_title: "A copied note stays closed",
        lock_body: "Each note is mixed with unused bytes from the pad. What leaves the phone looks like noise. Only the other phone has the same pad, so only that phone can turn the noise back into the note.",
        lock_spent: "Those bytes are spent after one use. The app shows the cost before you send, and the stock only goes down.",
        lab: "See a note turn into noise",
        try_note: "Type a short note",
        mix: "The sealed row is the note mixed with the pad.",
        note: "Note",
        pad: "Pad",
        sealed: "Sealed",
        mail_title: "Write even if the other phone is offline",
        mail_body: "The sealed note waits until the other phone picks it up, or for seven days. The mailbox cannot read the note. After pickup, or after the week, the copy is gone.",
        mail_caption: "The other phone has a week to come online.",
        phone_title: "Send the things a chat is for",
        phone_body: "Notes, photos, videos, voice messages, circles, and files. The remaining stock stays visible in the chat, so a large photo is never a surprise.",
        kind_notes: "Notes",
        kind_photos: "Photos",
        kind_videos: "Videos",
        kind_voice: "Voice messages",
        kind_circles: "Circles",
        kind_files: "Files",
        spent_sheet: "The stock after a few notes",
        spent_note: "Spent cells stay empty. Meet again when you want to add more.",
        who_title: "For a chat between two people",
        who_body: "luar fits a conversation that should start in person and stay on the two phones.",
        who_1: "Two people who can meet nearby.",
        who_2: "Anyone who does not want an account or a phone number.",
        who_3: "A chat whose text should stay on the phones.",
        faq_title: "Questions before you install",
        faq_q1: "Do I need an account or a phone number?",
        faq_a1: "No. The chat starts when two phones meet over Bluetooth.",
        faq_q2: "What if the other phone is offline?",
        faq_a2: "The sealed note waits up to seven days. If the other phone stays away longer, the copy is deleted.",
        faq_q3: "Can the mailbox read the note?",
        faq_a3: "No. It keeps a sealed copy and cannot open it. The text stays on the two phones.",
        faq_q4: "What happens when the pad runs out?",
        faq_a4: "Meet again and add more luarzinho. Bytes that were already spent do not come back.",
        faq_q5: "Which phones can install luar?",
        faq_a5: "Android 7 or newer. The button downloads the latest apk.",
        close_kicker: "Ready when you are",
        close_title: "Meet once, then write.",
        source: "Source on GitHub",
        foot: "luar keeps the note on the two phones.",
        language: "Language",
    },
    ru: {
        kicker: "Мессенджер для двух телефонов",
        headline: "Сообщения, которые откроет только второй телефон",
        lede: "Встретьтесь рядом, передайте одноразовый запас по Bluetooth и пишите. Записки, фото и голос остаются между этими двумя телефонами.",
        download: "Скачать для Android",
        latest: "Последний релиз",
        looking: "Ищу последний релиз",
        meta_account: "Без аккаунта",
        meta_meet: "Встреча рядом",
        meta_android: "Android 7 и новее",
        fresh_sheet: "Полный запас для первой записки",
        fresh_note: "Чат начинается с запасом свободных байтов. Каждая отправка тратит часть из них.",
        meet_title: "Чат с тем, кто стоит рядом",
        asks: "Просит",
        accepts: "Принимает",
        meet_body: "luar не просит номер телефона и аккаунт. Один телефон находит другой рядом и отправляет просьбу. Второй принимает, оба выбирают один запас, и байты один раз уходят по Bluetooth. Чат открывается только когда у обоих телефонов одни и те же байты.",
        meet_step_1: "Откройте список рядом и выберите второй телефон.",
        meet_step_2: "Примите просьбу и выберите один и тот же запас.",
        meet_step_3: "Дождитесь, пока запас будет у обоих, и пишите.",
        meet_caption: "Запас передают один раз, пока вы рядом.",
        lock_title: "Скопированная записка остаётся закрытой",
        lock_body: "Каждая записка смешивается со свободными байтами запаса. С телефона уходит шум. Тот же запас есть только у второго телефона, поэтому только он может вернуть из шума записку.",
        lock_spent: "Эти байты тратятся один раз. Приложение показывает цену до отправки, и запас только уменьшается.",
        lab: "Посмотрите, как записка становится шумом",
        try_note: "Напишите короткую записку",
        mix: "Закрытый ряд — это записка, смешанная с запасом.",
        note: "Записка",
        pad: "Запас",
        sealed: "Закрыто",
        mail_title: "Пишите, даже если второй телефон не в сети",
        mail_body: "Закрытая записка ждёт, пока второй телефон её заберёт, или семь дней. Почта не может прочитать записку. После получения или через неделю копии уже нет.",
        mail_caption: "У второго телефона есть неделя, чтобы выйти в сеть.",
        phone_title: "Отправляйте то, ради чего открывают чат",
        phone_body: "Записки, фото, видео, голосовые, кружки и файлы. Остаток запаса виден в чате, поэтому большое фото не становится неожиданностью.",
        kind_notes: "Записки",
        kind_photos: "Фото",
        kind_videos: "Видео",
        kind_voice: "Голосовые",
        kind_circles: "Кружки",
        kind_files: "Файлы",
        spent_sheet: "Запас после нескольких записок",
        spent_note: "Потраченные клетки остаются пустыми. Встретьтесь снова, когда захотите добавить запас.",
        who_title: "Для чата между двумя людьми",
        who_body: "luar подходит разговору, который начинается при встрече и остаётся на двух телефонах.",
        who_1: "Двоим, которые могут встретиться рядом.",
        who_2: "Тем, кому не нужен аккаунт и номер телефона.",
        who_3: "Чату, чей текст должен остаться на телефонах.",
        faq_title: "Вопросы перед установкой",
        faq_q1: "Нужен ли аккаунт или номер телефона?",
        faq_a1: "Нет. Чат начинается, когда два телефона встречаются по Bluetooth.",
        faq_q2: "Что если второй телефон не в сети?",
        faq_a2: "Закрытая записка ждёт до семи дней. Если второй телефон так и не выйдет в сеть, копия удаляется.",
        faq_q3: "Может ли почта прочитать записку?",
        faq_a3: "Нет. Она хранит закрытую копию и не может её открыть. Текст остаётся на двух телефонах.",
        faq_q4: "Что будет, когда запас кончится?",
        faq_a4: "Встретьтесь снова и добавьте luarzinho. Уже потраченные байты не возвращаются.",
        faq_q5: "На какие телефоны можно поставить luar?",
        faq_a5: "На Android 7 и новее. Кнопка скачивает последний apk.",
        close_kicker: "Можно начинать",
        close_title: "Встретьтесь один раз и пишите.",
        source: "Исходники на GitHub",
        foot: "luar оставляет записку на двух телефонах.",
        language: "Язык",
    },
    pt: {
        kicker: "Um mensageiro para dois telefones",
        headline: "Mensagens que só o outro telefone lê",
        lede: "Encontrem-se por perto, compartilhem um bloco de uso único por Bluetooth e escrevam. Notas, fotos e voz ficam entre esses dois telefones.",
        download: "Baixar para Android",
        latest: "Último lançamento",
        looking: "Procurando o último lançamento",
        meta_account: "Sem conta",
        meta_meet: "Encontro por perto",
        meta_android: "Android 7 ou mais novo",
        fresh_sheet: "Um bloco cheio, pronto para a primeira nota",
        fresh_note: "O chat começa com bytes livres. Cada envio gasta uma parte deles.",
        meet_title: "Comece o chat com quem está ao lado",
        asks: "Pede",
        accepts: "Aceita",
        meet_body: "O luar não pede número de telefone nem conta. Um telefone encontra o outro por perto e pede. O outro aceita, os dois escolhem o mesmo estoque, e o bloco segue uma vez por Bluetooth. O chat só abre depois que os dois telefones têm os mesmos bytes.",
        meet_step_1: "Abra a lista próxima e escolha o outro telefone.",
        meet_step_2: "Aceite o pedido e escolham o mesmo estoque.",
        meet_step_3: "Esperem até os dois terem o bloco e escrevam.",
        meet_caption: "O bloco passa uma vez, enquanto vocês estão juntos.",
        lock_title: "Uma nota copiada continua fechada",
        lock_body: "Cada nota se mistura com bytes livres do bloco. O que sai do telefone parece ruído. Só o outro telefone tem o mesmo bloco, então só ele devolve a nota.",
        lock_spent: "Esses bytes gastam-se uma vez. O aplicativo mostra o custo antes do envio, e o estoque só diminui.",
        lab: "Veja uma nota virar ruído",
        try_note: "Escreva uma nota curta",
        mix: "A linha fechada é a nota misturada com o bloco.",
        note: "Nota",
        pad: "Bloco",
        sealed: "Fechado",
        mail_title: "Escreva mesmo se o outro telefone estiver offline",
        mail_body: "A nota fechada espera até o outro telefone buscá-la, ou por sete dias. A caixa não lê a nota. Depois da busca, ou depois da semana, a cópia some.",
        mail_caption: "O outro telefone tem uma semana para ficar online.",
        phone_title: "Envie o que um chat serve para enviar",
        phone_body: "Notas, fotos, vídeos, mensagens de voz, círculos e arquivos. O estoque restante fica visível no chat, então uma foto grande não surpreende.",
        kind_notes: "Notas",
        kind_photos: "Fotos",
        kind_videos: "Vídeos",
        kind_voice: "Mensagens de voz",
        kind_circles: "Círculos",
        kind_files: "Arquivos",
        spent_sheet: "O estoque depois de algumas notas",
        spent_note: "As células gastas ficam vazias. Encontrem-se de novo para acrescentar mais.",
        who_title: "Para um chat entre duas pessoas",
        who_body: "O luar serve a uma conversa que começa pessoalmente e fica nos dois telefones.",
        who_1: "Duas pessoas que podem se encontrar por perto.",
        who_2: "Quem não quer conta nem número de telefone.",
        who_3: "Um chat cujo texto deve ficar nos telefones.",
        faq_title: "Perguntas antes de instalar",
        faq_q1: "Preciso de conta ou número de telefone?",
        faq_a1: "Não. O chat começa quando dois telefones se encontram por Bluetooth.",
        faq_q2: "E se o outro telefone estiver offline?",
        faq_a2: "A nota fechada espera até sete dias. Se o outro telefone não aparecer, a cópia é apagada.",
        faq_q3: "A caixa consegue ler a nota?",
        faq_a3: "Não. Ela guarda uma cópia fechada e não consegue abri-la. O texto fica nos dois telefones.",
        faq_q4: "O que acontece quando o bloco acaba?",
        faq_a4: "Encontrem-se de novo e acrescentem luarzinho. Os bytes já gastos não voltam.",
        faq_q5: "Em quais telefones o luar instala?",
        faq_a5: "Android 7 ou mais novo. O botão baixa o apk mais recente.",
        close_kicker: "Quando quiser",
        close_title: "Encontrem-se uma vez e escrevam.",
        source: "Código no GitHub",
        foot: "O luar deixa a nota nos dois telefones.",
        language: "Idioma",
    },
    zh: {
        kicker: "给两部手机用的信使",
        headline: "只有另一部手机读得懂的消息",
        lede: "在附近见面，用蓝牙交出一次一密，然后开始写。笔记、照片和语音只留在这两部手机之间。",
        download: "下载 Android 版",
        latest: "最新版本",
        looking: "正在查找最新版本",
        meta_account: "不用账号",
        meta_meet: "附近见面",
        meta_android: "Android 7 或更新",
        fresh_sheet: "一本满的密码本，等着第一条笔记",
        fresh_note: "聊天从一笔尚未使用的字节开始。每次发送都会花掉其中一部分。",
        meet_title: "和身边的人开始聊天",
        asks: "发起",
        accepts: "接受",
        meet_body: "luar 不要电话号码，也不要账号。一部手机在附近找到另一部并发出请求。另一部接受，双方选定同样的存量，密码本经蓝牙只走一次。只有两部手机拿到同一串字节之后，聊天才会打开。",
        meet_step_1: "打开附近列表，选中另一部手机。",
        meet_step_2: "接受请求，并选定同样的存量。",
        meet_step_3: "等两部手机都拿到密码本，然后开始写。",
        meet_caption: "密码本只在你们见面时交出一次。",
        lock_title: "被复制的笔记仍然打不开",
        lock_body: "每条笔记都会和密码本里尚未使用的字节混在一起。离开手机的内容看起来像噪声。只有另一部手机拿着同一本密码本，所以只有它能把噪声变回笔记。",
        lock_spent: "这些字节只用一次。发送前应用会显示花费，存量只会减少。",
        lab: "看一条笔记怎样变成噪声",
        try_note: "写一条短笔记",
        mix: "封好的那一行，就是笔记和密码本混在一起。",
        note: "笔记",
        pad: "密码本",
        sealed: "封好",
        mail_title: "对方不在线也可以先写",
        mail_body: "封好的笔记会等到另一部手机取走，或者保存七天。信箱读不到这条笔记。取走之后，或者一周之后，副本就没有了。",
        mail_caption: "另一部手机有一周时间上线。",
        phone_title: "聊天里要发的，这里都能发",
        phone_body: "笔记、照片、视频、语音、圆形短片和文件。剩余存量一直显示在聊天里，大照片不会突然花掉一大截。",
        kind_notes: "笔记",
        kind_photos: "照片",
        kind_videos: "视频",
        kind_voice: "语音",
        kind_circles: "圆形短片",
        kind_files: "文件",
        spent_sheet: "写过几条之后的存量",
        spent_note: "用过的格子保持空白。想再加存量时，再见面一次。",
        who_title: "给两个人之间的聊天",
        who_body: "luar 适合从见面开始、并且留在两部手机上的对话。",
        who_1: "能在附近见面的两个人。",
        who_2: "不想要账号和电话号码的人。",
        who_3: "希望文字留在手机上的聊天。",
        faq_title: "安装前会问的事",
        faq_q1: "需要账号或电话号码吗？",
        faq_a1: "不需要。两部手机通过蓝牙见面后，聊天就开始。",
        faq_q2: "如果另一部手机不在线呢？",
        faq_a2: "封好的笔记最多等七天。如果另一部手机一直不上线，副本会被删掉。",
        faq_q3: "信箱能读到笔记吗？",
        faq_a3: "不能。它只保存封好的副本，打不开。文字留在两部手机上。",
        faq_q4: "密码本用完了怎么办？",
        faq_a4: "再见面一次，加上 luarzinho。已经花掉的字节不会回来。",
        faq_q5: "哪些手机能安装 luar？",
        faq_a5: "Android 7 或更新。按钮会下载最新的 apk。",
        close_kicker: "准备好了就开始",
        close_title: "见一次面，然后开始写。",
        source: "GitHub 上的源码",
        foot: "luar 把笔记留在两部手机上。",
        language: "语言",
    },
    ja: {
        kicker: "ふたつの電話のためのメッセンジャー",
        headline: "相手の電話だけが読めるメッセージ",
        lede: "近くで会い、bluetooth で使い捨てパッドを渡し、書き始めます。メモも写真も声も、そのふたつの電話のあいだに残ります。",
        download: "Android 版をダウンロード",
        latest: "最新リリース",
        looking: "最新リリースを探しています",
        meta_account: "アカウント不要",
        meta_meet: "近くで会う",
        meta_android: "Android 7 以降",
        fresh_sheet: "最初のメモを待つ、いっぱいのパッド",
        fresh_note: "チャットは未使用のバイトから始まります。送るたびにその一部を使います。",
        meet_title: "そばにいる人とチャットを始める",
        asks: "頼む",
        accepts: "受ける",
        meet_body: "luar は電話番号もアカウントも求めません。一方の電話が近くでもう一方を見つけ、頼みます。もう一方が受け、二人は同じ量を選び、パッドは bluetooth で一度だけ渡ります。両方の電話が同じバイトを持ってから、チャットが開きます。",
        meet_step_1: "近くの一覧を開き、もう一方の電話を選びます。",
        meet_step_2: "頼みを受け、同じ量を選びます。",
        meet_step_3: "両方の電話にパッドが届いてから書きます。",
        meet_caption: "パッドは一緒にいるあいだに一度だけ渡します。",
        lock_title: "コピーされたメモは閉じたまま",
        lock_body: "メモはパッドの未使用バイトと混ざります。電話から出るものは雑音に見えます。同じパッドを持つのは相手の電話だけなので、雑音をメモに戻せるのもその電話だけです。",
        lock_spent: "そのバイトは一度だけ使います。送る前にアプリが費用を示し、残りは減る一方です。",
        lab: "メモが雑音になる様子",
        try_note: "短いメモを書いてください",
        mix: "封をした行は、メモとパッドを混ぜたものです。",
        note: "メモ",
        pad: "パッド",
        sealed: "封をした結果",
        mail_title: "相手の電話がオフラインでも書けます",
        mail_body: "封をしたメモは、相手の電話が受け取るまで、または七日のあいだ待ちます。郵便受けはメモを読めません。受け取ったあと、または一週間のあと、写しは消えます。",
        mail_caption: "相手の電話には、オンラインになるまで一週間あります。",
        phone_title: "チャットで送りたいものを送る",
        phone_body: "メモ、写真、動画、音声、丸い動画、ファイル。残りの量はチャットに出たままなので、大きな写真でも驚きません。",
        kind_notes: "メモ",
        kind_photos: "写真",
        kind_videos: "動画",
        kind_voice: "音声",
        kind_circles: "丸い動画",
        kind_files: "ファイル",
        spent_sheet: "いくつか書いたあとの残り",
        spent_note: "使ったマスは空のままです。足したいときは、もう一度会ってください。",
        who_title: "ふたりのチャットのために",
        who_body: "luar は、会って始まり、ふたつの電話に残る会話に向いています。",
        who_1: "近くで会えるふたり。",
        who_2: "アカウントも電話番号もいらない人。",
        who_3: "文章を電話の中に残したいチャット。",
        faq_title: "入れる前の質問",
        faq_q1: "アカウントや電話番号は必要ですか？",
        faq_a1: "いいえ。ふたつの電話が bluetooth で会うと、チャットが始まります。",
        faq_q2: "相手の電話がオフラインなら？",
        faq_a2: "封をしたメモは最大七日待ちます。相手がそれ以上現れなければ、写しは消えます。",
        faq_q3: "郵便受けはメモを読めますか？",
        faq_a3: "いいえ。封をした写しを置くだけで、開くことはできません。文章はふたつの電話に残ります。",
        faq_q4: "パッドがなくなったら？",
        faq_a4: "もう一度会って luarzinho を足します。使ったバイトは戻りません。",
        faq_q5: "どの電話に入れられますか？",
        faq_a5: "Android 7 以降です。ボタンは最新の apk をダウンロードします。",
        close_kicker: "準備ができたら",
        close_title: "一度会って、書き始める。",
        source: "GitHub のソース",
        foot: "luar はメモをふたつの電話に残します。",
        language: "言語",
    },
    ko: {
        kicker: "두 대의 전화를 위한 메신저",
        headline: "상대 전화만 읽을 수 있는 메시지",
        lede: "근처에서 만나 블루투스로 일회용 패드를 건넨 뒤 글을 씁니다. 쪽지와 사진과 목소리는 그 두 전화 사이에 남습니다.",
        download: "Android용 내려받기",
        latest: "최신 릴리스",
        looking: "최신 릴리스를 찾는 중",
        meta_account: "계정 없음",
        meta_meet: "근처에서 만나기",
        meta_android: "Android 7 이상",
        fresh_sheet: "첫 쪽지를 기다리는 가득한 패드",
        fresh_note: "대화는 아직 쓰지 않은 바이트로 시작합니다. 보낼 때마다 그중 일부를 씁니다.",
        meet_title: "곁에 있는 사람과 대화를 시작하세요",
        asks: "요청",
        accepts: "수락",
        meet_body: "luar는 전화번호도 계정도 묻지 않습니다. 한 전화가 근처에서 다른 전화를 찾아 요청합니다. 다른 전화가 받고, 둘은 같은 양을 고르며, 패드는 블루투스로 한 번만 건너갑니다. 두 전화가 같은 바이트를 가진 뒤에야 대화가 열립니다.",
        meet_step_1: "근처 목록을 열고 다른 전화를 고릅니다.",
        meet_step_2: "요청을 받고 같은 양을 고릅니다.",
        meet_step_3: "두 전화에 패드가 도착한 뒤 글을 씁니다.",
        meet_caption: "패드는 함께 있을 때 한 번만 건넵니다.",
        lock_title: "복사된 쪽지는 닫힌 채로 남습니다",
        lock_body: "쪽지마다 패드의 아직 쓰지 않은 바이트와 섞입니다. 전화를 떠나는 내용은 잡음처럼 보입니다. 같은 패드는 상대 전화만 가지고 있어서, 잡음을 쪽지로 되돌릴 수 있는 것도 그 전화뿐입니다.",
        lock_spent: "그 바이트는 한 번만 씁니다. 보내기 전에 앱이 비용을 보여 주고, 남은 양은 줄기만 합니다.",
        lab: "쪽지가 잡음이 되는 모습",
        try_note: "짧은 쪽지를 적어 보세요",
        mix: "봉인된 줄은 쪽지와 패드가 섞인 결과입니다.",
        note: "쪽지",
        pad: "패드",
        sealed: "봉인",
        mail_title: "상대 전화가 오프라인이어도 먼저 쓰세요",
        mail_body: "봉인된 쪽지는 다른 전화가 가져갈 때까지, 또는 이레 동안 기다립니다. 우편함은 쪽지를 읽지 못합니다. 가져간 뒤, 또는 일주일이 지나면 사본은 사라집니다.",
        mail_caption: "다른 전화는 온라인에 들어올 일주일이 있습니다.",
        phone_title: "대화에서 보내는 것들을 보내세요",
        phone_body: "쪽지, 사진, 영상, 음성, 원형 영상, 파일. 남은 양이 대화에 계속 보여서, 큰 사진도 갑자기 많이 닳지 않습니다.",
        kind_notes: "쪽지",
        kind_photos: "사진",
        kind_videos: "영상",
        kind_voice: "음성",
        kind_circles: "원형 영상",
        kind_files: "파일",
        spent_sheet: "몇 통을 쓴 뒤의 남은 양",
        spent_note: "쓴 칸은 빈 채로 남습니다. 더하고 싶을 때 다시 만나세요.",
        who_title: "두 사람 사이의 대화를 위해",
        who_body: "luar는 만나서 시작되고 두 전화에 남는 대화에 맞습니다.",
        who_1: "근처에서 만날 수 있는 두 사람.",
        who_2: "계정과 전화번호가 필요 없는 사람.",
        who_3: "글이 전화 안에 남기를 바라는 대화.",
        faq_title: "설치하기 전에 묻는 것",
        faq_q1: "계정이나 전화번호가 필요한가요?",
        faq_a1: "아니요. 두 전화가 블루투스로 만나면 대화가 시작됩니다.",
        faq_q2: "다른 전화가 오프라인이면요?",
        faq_a2: "봉인된 쪽지는 최대 이레를 기다립니다. 다른 전화가 그보다 오래 나타나지 않으면 사본은 지워집니다.",
        faq_q3: "우편함이 쪽지를 읽을 수 있나요?",
        faq_a3: "아니요. 봉인된 사본만 보관하고 열 수는 없습니다. 글은 두 전화에 남습니다.",
        faq_q4: "패드가 떨어지면요?",
        faq_a4: "다시 만나 luarzinho를 더합니다. 이미 쓴 바이트는 돌아오지 않습니다.",
        faq_q5: "어떤 전화에 설치할 수 있나요?",
        faq_a5: "Android 7 이상입니다. 버튼은 최신 apk를 내려받습니다.",
        close_kicker: "준비되면",
        close_title: "한 번 만나고, 글을 쓰세요.",
        source: "GitHub의 소스",
        foot: "luar는 쪽지를 두 전화에 남깁니다.",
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
