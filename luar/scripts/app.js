const LANGS = ["en", "ru", "pt", "zh", "ja", "ko"];
const LABELS = { en: "EN", ru: "RU", pt: "PT", zh: "中文", ja: "日本語", ko: "한국어" };
const NAMES = { en: "English", ru: "Русский", pt: "Português", zh: "中文", ja: "日本語", ko: "한국어" };
const RELEASES = "https://api.github.com/repos/Nergan/luar/releases/latest";
const FALLBACK = "https://github.com/Nergan/luar/releases/latest";
const REPO = "https://github.com/Nergan/luar";

const COPY = {
    en: {
        headline: "luar — an anonymous messenger",
        why_title: "Why would I need another messenger?",
        why_body: "Most messengers protect chats with short keys and count on the fact that guessing one would take an incredibly long time. luar works differently and uses a one-time pad: each message spends a random key of the same length, which is never used again.",
        byte_1: "Here it is with a single byte. Say you are sending 00110010, and you and your friend already hold the same random byte, 11000101. The phone compares them bit by bit and writes a one where they differ and a zero where they match (this is called XOR). The result is 11110111, and that is what travels over the internet.",
        byte_2: "Your friend does the same with their copy of the key and gets 00110010 back. Anyone who intercepts the message learns nothing from it, because without the key it could stand for any other byte. Both phones then erase the spent key.",
        simple_title: "If it’s that simple, why doesn’t everyone do it?",
        simple_body: "Mostly because it isn’t very convenient. If the key is truly random, known only to the two of you and used once, even the most powerful computer cannot decrypt the chat. But each of those conditions has to be met honestly, and this is how we handle them.",
        play_title: "See how it works",
        close_title: "All you need now is someone to talk to",
        close_body: "Install luar on your phone and on your friend’s, then connect the two the next time you meet.",
        download: "Download for Android",
        repo: "GitHub",
        latest: "Latest release",
        looking: "Looking up the latest release",
        language: "Language",
        rules: [
            ["The key has to be random", "Modern phones handle this well. The key is made right on your device by its random number generator, and the server takes no part."],
            ["And at least as long as the message", "So it takes up storage. The two of you choose how much each chat gets when you meet, and before you send, the app shows how much your text, photo or voice note will use."],
            ["It can only be used once", "As soon as part of the key is spent, the app erases it on both phones, so it can’t be used again."],
            ["And it has to be handed over privately", "This is the hardest condition, and the reason we ask you to meet. Yes, Bluetooth can be intercepted by someone standing very close, but our paranoia hasn’t gone that far yet. When the supply runs out, you’ll have to meet again. It isn’t very convenient, but it is a good excuse :^)"],
        ],
        faq: [
            ["How do I sign up?", "There is no separate sign-up. Your account is tied to your phone."],
            ["Is there an iPhone or desktop version?", "No, luar runs only on Android 7 and newer."],
            ["Where are chats kept?", "On your phones. The server only takes the encrypted message and holds it until your friend picks it up."],
            ["Is it P2P?", "No. The phones talk directly when you meet, and messages go through the server afterwards."],
            ["What if my friend stays offline?", "The server keeps a message for seven days and then deletes it, so it never arrives."],
            ["Can the server read messages?", "No, it has no key. To the server they are random bytes, just as they would be to anyone intercepting them."],
        ],
        game: { n: ["Mo", "Pip"], to: ["Mo → Pip", "Pip → Mo"], meet: "Meet up", part: "Part ways" },
    },
    ru: {
        headline: "luar — анонимный мессенджер",
        why_title: "Зачем мне ещё один мессенджер?",
        why_body: "В большинстве мессенджеров переписку защищают короткие ключи, и расчёт строится на том, что подбирать их пришлось бы невероятно долго. luar устроен иначе и использует одноразовый блокнот: на каждое сообщение тратится случайный ключ такой же длины, который больше никогда не повторится.",
        byte_1: "Вот как это выглядит на одном байте. Допустим, вы отправляете 00110010, а у вас и у собеседника заранее лежит одинаковый случайный байт 11000101. Телефон сравнивает их бит за битом и пишет единицу там, где биты разные, и ноль там, где совпадают (это называется XOR). Получается 11110111, и именно это уходит через интернет.",
        byte_2: "Собеседник проделывает то же самое со своей копией ключа и получает обратно 00110010. Тому, кто перехватил сообщение по дороге, оно ничего не скажет, ведь без ключа за ним может скрываться любой другой байт. А потраченный ключ оба телефона стирают.",
        simple_title: "Если всё так просто, почему так делают не все?",
        simple_body: "В основном потому, что этим не очень удобно пользоваться. Если ключ по-настоящему случайный, есть только у вас двоих и используется один раз, такую переписку не расшифровать даже самым мощным компьютером. Но все эти условия нужно честно выполнять, и вот как мы с ними обходимся.",
        play_title: "Посмотрите, как это работает",
        close_title: "Осталось найти собеседника",
        close_body: "Установите luar себе и человеку, с которым хотите переписываться, а когда увидитесь, соедините телефоны.",
        download: "Скачать для Android",
        repo: "GitHub",
        latest: "Последний релиз",
        looking: "Ищу последний релиз",
        language: "Язык",
        rules: [
            ["Ключ должен быть случайным", "С этим у современных телефонов давно нет проблем. Ключ создаётся прямо на вашем устройстве его генератором случайных чисел, и сервер в этом не участвует."],
            ["И не короче самого сообщения", "Поэтому он занимает место в памяти. Сколько отдать под каждый чат, вы решаете вдвоём при встрече, а перед отправкой приложение покажет, сколько запаса уйдёт на ваш текст, фото или голосовое."],
            ["Использовать его можно один раз", "Как только часть ключа потрачена, приложение стирает её на обоих телефонах, так что пустить её в дело повторно уже не получится."],
            ["И передать так, чтобы никто не подсмотрел", "Это самое тяжёлое условие, и из-за него мы просим вас встретиться вживую. Да, Bluetooth тоже можно перехватить, если стоять совсем рядом, но так далеко наша паранойя пока не зашла. Когда запас кончится, придётся увидеться снова. Это не очень удобно, зато есть лишний повод :^)"],
        ],
        faq: [
            ["Как зарегистрироваться?", "Отдельной регистрации нет, аккаунт привязан к вашему телефону."],
            ["А на iPhone или компьютере он есть?", "Нет, luar работает только на Android, начиная с седьмой версии."],
            ["Где хранится переписка?", "На ваших телефонах. Сервер только принимает зашифрованное сообщение и держит его, пока собеседник не заберёт."],
            ["Это P2P?", "Нет. Напрямую телефоны общаются при встрече, а сообщения потом идут через сервер."],
            ["Что будет, если собеседник долго не заходит?", "Сервер хранит сообщение семь дней и потом удаляет. Если за это время он так и не появится в сети, сообщение до него не дойдёт."],
            ["Может ли сервер прочитать сообщения?", "Нет, ключа у него нет. Для сервера это такой же случайный набор байтов, как и для любого, кто попробует их перехватить."],
        ],
        game: { n: ["Мо", "Пип"], to: ["Мо → Пип", "Пип → Мо"], meet: "Встретиться", part: "Разойтись" },
    },
    pt: {
        headline: "luar — um mensageiro anônimo",
        why_title: "Por que eu precisaria de mais um mensageiro?",
        why_body: "A maioria dos mensageiros protege a conversa com chaves curtas e conta com o fato de que adivinhar uma delas levaria um tempo incrivelmente longo. O luar funciona de outro jeito e usa um bloco de uso único: cada mensagem gasta uma chave aleatória do mesmo tamanho, que nunca se repete.",
        byte_1: "Veja isso com um único byte. Digamos que você envia 00110010, e você e seu amigo já têm o mesmo byte aleatório, 11000101. O telefone compara os dois bit a bit e escreve um onde eles diferem e zero onde coincidem (isso se chama XOR). O resultado é 11110111, e é isso que viaja pela internet.",
        byte_2: "Seu amigo faz o mesmo com a cópia da chave e recupera 00110010. Quem interceptar a mensagem não aprende nada com ela, porque sem a chave ela poderia representar qualquer outro byte. Os dois telefones então apagam a chave gasta.",
        simple_title: "Se é tão simples, por que nem todo mundo faz assim?",
        simple_body: "Principalmente porque não é muito cômodo. Se a chave for de fato aleatória, conhecida só por vocês dois e usada uma vez, nem o computador mais potente consegue decifrar a conversa. Mas cada uma dessas condições precisa ser cumprida de verdade, e é assim que lidamos com elas.",
        play_title: "Veja como funciona",
        close_title: "Agora só falta alguém para conversar",
        close_body: "Instale o luar no seu telefone e no do seu amigo, e conectem os dois na próxima vez que se encontrarem.",
        download: "Baixar para Android",
        repo: "GitHub",
        latest: "Último lançamento",
        looking: "Procurando o último lançamento",
        language: "Idioma",
        rules: [
            ["A chave precisa ser aleatória", "Os telefones de hoje resolvem isso bem. A chave nasce no seu aparelho, pelo gerador de números aleatórios, e o servidor não participa."],
            ["E pelo menos tão longa quanto a mensagem", "Por isso ela ocupa espaço. Vocês dois escolhem quanto cada chat recebe quando se encontram, e antes de enviar o aplicativo mostra quanto o texto, a foto ou o áudio vai gastar."],
            ["Ela só pode ser usada uma vez", "Assim que uma parte da chave é gasta, o aplicativo a apaga nos dois telefones, então não dá para usá-la de novo."],
            ["E precisa ser entregue em particular", "Esta é a condição mais difícil, e o motivo de pedirmos que vocês se encontrem. Sim, o Bluetooth pode ser interceptado por alguém muito perto, mas nossa paranoia ainda não chegou tão longe. Quando o estoque acabar, será preciso se encontrar de novo. Não é muito cômodo, mas é uma boa desculpa :^)"],
        ],
        faq: [
            ["Como faço para me cadastrar?", "Não há um cadastro separado. A conta fica ligada ao seu telefone."],
            ["Existe versão para iPhone ou computador?", "Não. O luar funciona só no Android 7 ou mais novo."],
            ["Onde a conversa fica guardada?", "Nos seus telefones. O servidor só recebe a mensagem cifrada e a guarda até o outro telefone buscá-la."],
            ["Isso é P2P?", "Não. Os telefones falam direto quando vocês se encontram, e depois as mensagens passam pelo servidor."],
            ["E se o outro telefone ficar muito tempo offline?", "O servidor guarda a mensagem por sete dias e depois a apaga. Se nesse prazo o outro telefone não entrar na rede, a mensagem não chega."],
            ["O servidor consegue ler as mensagens?", "Não, ele não tem a chave. Para o servidor elas são bytes aleatórios, como seriam para qualquer um que tentasse interceptá-las."],
        ],
        game: { n: ["Mo", "Pip"], to: ["Mo → Pip", "Pip → Mo"], meet: "Encontrar-se", part: "Separar-se" },
    },
    zh: {
        headline: "luar — 匿名信使",
        why_title: "我为什么还需要一个信使？",
        why_body: "大多数信使用短密钥保护聊天，并指望猜中一把钥匙要花上难以置信的长时间。luar 不一样，它用一次一密：每条消息花掉一把同样长度的随机钥匙，而且这把钥匙再也不会重复使用。",
        byte_1: "用一个字节来看。假设你要发送 00110010，你和朋友事先都拿着同一个随机字节 11000101。手机逐位比较，不同就写 1，相同就写 0（这叫做 XOR）。结果是 11110111，网上走的就是它。",
        byte_2: "朋友用自己那份钥匙做同样的事，就拿回 00110010。路上截到这条消息的人什么也读不出来，因为没有钥匙，它也可以代表任何一个别的字节。用过的钥匙，两部手机都会擦掉。",
        simple_title: "如果这么简单，为什么不是人人都这样做？",
        simple_body: "主要是因为用起来不太方便。如果钥匙真正随机，只有你们两人知道，并且只用一次，再强的计算机也解不开这段聊天。但这些条件都得老实做到，下面是我们怎么处理它们。",
        play_title: "看看它怎么工作",
        close_title: "现在只差一个可以说话的人",
        close_body: "把 luar 装到你的手机和对方的手机上，下次见面时把两部手机连起来。",
        download: "下载 Android 版",
        repo: "GitHub",
        latest: "最新版本",
        looking: "正在查找最新版本",
        language: "语言",
        rules: [
            ["钥匙必须是随机的", "现在的手机早就做得到。钥匙由你设备上的随机数发生器直接生成，服务器不参与。"],
            ["而且不能短于消息本身", "所以它占存储。每个聊天分多少，你们见面时一起决定；发送前，应用会显示这段文字、照片或语音要用掉多少。"],
            ["而且只能用一次", "钥匙的一部分一旦花掉，应用就在两部手机上把它擦掉，没法再拿来用。"],
            ["而且要在没人偷看的情况下交出去", "这是最难的一条，所以我们请你们当面见面。没错，站得很近时蓝牙也可能被截到，但我们的多疑还没走到那一步。存量用完后，还得再见一次。这不太方便，不过也多了一个见面的理由 :^)"],
        ],
        faq: [
            ["怎么注册？", "没有单独的注册。账号绑在你的手机上。"],
            ["有 iPhone 或电脑版吗？", "没有。luar 只在 Android 7 及更新的系统上运行。"],
            ["聊天存在哪里？", "在你们的手机上。服务器只收下加密消息，并保存到对方取走为止。"],
            ["这是 P2P 吗？", "不是。见面时两部手机直接交谈，之后的消息经过服务器。"],
            ["如果对方很久不上线呢？", "服务器把消息保存七天，然后删除。如果这段时间对方一直没上网，消息就到不了。"],
            ["服务器能读到消息吗？", "不能，它没有钥匙。对服务器来说，这和任何截获它们的人看到的一样，只是一串随机字节。"],
        ],
        game: { n: ["莫", "皮普"], to: ["莫 → 皮普", "皮普 → 莫"], meet: "见面", part: "分开" },
    },
    ja: {
        headline: "luar — 匿名のメッセンジャー",
        why_title: "なぜもうひとつメッセンジャーが必要なのか？",
        why_body: "多くのメッセンジャーは短い鍵で会話を守り、その鍵を当てるには途方もない時間がかかる、という前提に立っています。luar は違い、使い捨てパッドを使います。メッセージごとに同じ長さの乱数の鍵を使い、その鍵は二度と繰り返しません。",
        byte_1: "1バイトで見てみます。00110010 を送るとします。あなたと相手は、同じ乱数のバイト 11000101 をあらかじめ持っています。電話はビットごとに比べ、違うところに 1、同じところに 0 を書きます（これを XOR と呼びます）。結果は 11110111 で、インターネットを通るのはこれです。",
        byte_2: "相手も自分の鍵で同じことをして、00110010 を取り戻します。途中でメッセージを横取りした人には、何も分かりません。鍵がなければ、それは別のどのバイトにもなり得るからです。使った鍵は、両方の電話が消します。",
        simple_title: "そんなに簡単なら、なぜみんながそうしないのか？",
        simple_body: "主に、使うのがあまり便利ではないからです。鍵が本当に乱数で、二人だけが知り、一度しか使わないなら、いちばん強い計算機でも会話は解けません。ただし、その条件をどれも正直に守る必要があり、私たちはこう扱っています。",
        play_title: "どう動くかを見る",
        close_title: "あとは話す相手を見つけるだけ",
        close_body: "luar を自分の電話と相手の電話に入れ、次に会ったときに二つの電話をつないでください。",
        download: "Android 版をダウンロード",
        repo: "GitHub",
        latest: "最新リリース",
        looking: "最新リリースを探しています",
        language: "言語",
        rules: [
            ["鍵は乱数でなければならない", "今の電話では、これはもう問題になりません。鍵は端末の乱数発生器がその場で作り、サーバーは関わりません。"],
            ["そしてメッセージより短くてはならない", "だから保存場所を使います。各チャットにどれだけ渡すかは、会ったときに二人で決めます。送る前に、アプリは文章や写真や音声がどれだけ使うかを示します。"],
            ["一度しか使えない", "鍵の一部を使った時点で、アプリは両方の電話でそれを消します。もう一度使うことはできません。"],
            ["そして誰にも見られずに渡さなければならない", "これが一番難しい条件で、会ってほしい理由です。すぐそばに立てば bluetooth も横取りできますが、私たちの疑いはまだそこまでは行っていません。残りがなくなったら、また会う必要があります。あまり便利ではありませんが、会う口実にはなります :^)"],
        ],
        faq: [
            ["どう登録しますか？", "別の登録はありません。アカウントは電話に結びついています。"],
            ["iPhone やパソコン版はありますか？", "ありません。luar は Android 7 以降だけで動きます。"],
            ["会話はどこに保存されますか？", "あなたの電話の中です。サーバーは暗号化されたメッセージを受け取り、相手が取りに来るまで置くだけです。"],
            ["これは P2P ですか？", "いいえ。会ったときは電話同士が直接話し、その後のメッセージはサーバーを通ります。"],
            ["相手が長く入ってこないとどうなりますか？", "サーバーはメッセージを七日置き、そのあと消します。そのあいだ相手が一度もオンラインにならなければ、メッセージは届きません。"],
            ["サーバーはメッセージを読めますか？", "いいえ。鍵がありません。サーバーにとっても、横取りする人にとっても、同じ乱数のバイト列です。"],
        ],
        game: { n: ["モ", "ピプ"], to: ["モ → ピプ", "ピプ → モ"], meet: "会う", part: "離れる" },
    },
    ko: {
        headline: "luar — 익명 메신저",
        why_title: "왜 메신저가 하나 더 필요할까요?",
        why_body: "대부분의 메신저는 짧은 열쇠로 대화를 지키고, 그 열쇠를 맞히려면 믿을 수 없을 만큼 오래 걸린다는 계산에 기댑니다. luar는 다르게 움직이며 일회용 패드를 씁니다. 메시지마다 같은 길이의 무작위 열쇠를 쓰고, 그 열쇠는 다시는 반복되지 않습니다.",
        byte_1: "한 바이트로 보겠습니다. 00110010을 보낸다고 합시다. 당신과 친구는 같은 무작위 바이트 11000101을 미리 가지고 있습니다. 전화는 비트를 하나씩 비교해, 다르면 1, 같으면 0을 적습니다(이것을 XOR라고 합니다). 결과는 11110111이고, 인터넷으로 가는 것은 바로 이것입니다.",
        byte_2: "친구도 자기 열쇠로 같은 일을 해서 00110010을 되찾습니다. 도중에 메시지를 가로챈 사람은 아무것도 알 수 없습니다. 열쇠가 없으면 그것은 다른 어떤 바이트일 수도 있기 때문입니다. 쓴 열쇠는 두 전화가 모두 지웁니다.",
        simple_title: "그렇게 간단하면, 왜 모두가 그렇게 하지 않을까요?",
        simple_body: "주로 쓰기가 그리 편하지 않기 때문입니다. 열쇠가 정말 무작위이고, 두 사람만 알고, 한 번만 쓰인다면, 가장 강력한 컴퓨터도 그 대화를 풀 수 없습니다. 다만 그 조건을 모두 정직하게 지켜야 하고, 우리는 이렇게 다룹니다.",
        play_title: "어떻게 움직이는지 보기",
        close_title: "이제 이야기할 사람만 있으면 됩니다",
        close_body: "luar를 당신 전화와 상대 전화에 설치하고, 다음에 만날 때 두 전화를 연결하세요.",
        download: "Android용 내려받기",
        repo: "GitHub",
        latest: "최신 릴리스",
        looking: "최신 릴리스를 찾는 중",
        language: "언어",
        rules: [
            ["열쇠는 무작위여야 합니다", "요즘 전화는 이것을 잘 해냅니다. 열쇠는 기기의 난수 발생기가 바로 만들고, 서버는 여기에 끼지 않습니다."],
            ["그리고 메시지보다 짧으면 안 됩니다", "그래서 저장 공간을 씁니다. 대화마다 얼마나 줄지는 만날 때 둘이 정하고, 보내기 전에 앱이 글, 사진, 음성이 얼마나 쓸지 보여 줍니다."],
            ["한 번만 쓸 수 있습니다", "열쇠의 일부를 쓰는 즉시 앱이 두 전화에서 그것을 지우므로, 다시 쓸 수 없습니다."],
            ["그리고 아무도 엿보지 못하게 건네야 합니다", "이것이 가장 어려운 조건이고, 만나 달라고 하는 이유입니다. 아주 가까이 서 있으면 블루투스도 가로챌 수 있지만, 우리의 의심은 아직 거기까지 가지 않았습니다. 남은 양이 떨어지면 다시 만나야 합니다. 그리 편하지는 않지만, 만날 구실은 됩니다 :^)"],
        ],
        faq: [
            ["어떻게 가입하나요?", "따로 가입하지 않습니다. 계정은 전화에 묶여 있습니다."],
            ["아이폰이나 컴퓨터 버전이 있나요?", "없습니다. luar는 Android 7 이상에서만 동작합니다."],
            ["대화는 어디에 저장되나요?", "여러분의 전화에 있습니다. 서버는 암호화된 메시지만 받아, 상대가 가져갈 때까지 들고 있습니다."],
            ["이게 P2P인가요?", "아닙니다. 만날 때는 전화끼리 직접 이야기하고, 그다음 메시지는 서버를 지납니다."],
            ["상대가 오래 들어오지 않으면요?", "서버는 메시지를 이레 동안 두고 지웁니다. 그사이 상대가 한 번도 온라인에 오지 않으면 메시지는 닿지 않습니다."],
            ["서버가 메시지를 읽을 수 있나요?", "없습니다. 열쇠가 없습니다. 서버에게도, 가로채는 사람에게도, 같은 무작위 바이트입니다."],
        ],
        game: { n: ["모", "핍"], to: ["모 → 핍", "핍 → 모"], meet: "만나기", part: "헤어지기" },
    },
};

const $ = (selector) => document.querySelector(selector);
const rnd = (n) => (Math.random() * n) | 0;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

let lang = currentLang();
let release = null;
let g;

function currentLang() {
    const saved = localStorage.getItem("luar-lang");
    return LANGS.includes(saved) ? saved : "en";
}

function fillList(node, rows, tagName) {
    node.replaceChildren();
    rows.forEach((row) => {
        if (tagName === "li") {
            const item = document.createElement("li");
            const title = document.createElement("b");
            const body = document.createElement("span");
            title.textContent = row[0];
            body.textContent = row[1];
            item.append(title, body);
            node.appendChild(item);
            return;
        }
        const term = document.createElement("dt");
        const detail = document.createElement("dd");
        term.textContent = row[0];
        detail.textContent = row[1];
        node.append(term, detail);
    });
}

function applyLang(next) {
    lang = LANGS.includes(next) ? next : "en";
    const copy = COPY[lang];
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-i18n]").forEach((node) => {
        const key = node.getAttribute("data-i18n");
        if (copy[key]) node.textContent = copy[key];
    });
    fillList($("#rules"), copy.rules, "li");
    fillList($("#faq"), copy.faq, "dl");
    $("#lb").textContent = `${LABELS[lang]} ▴`;
    $("#lang").setAttribute("aria-label", copy.language);
    $("#lm").querySelectorAll("button").forEach((button) => {
        button.setAttribute("aria-pressed", button.dataset.lang === lang ? "true" : "false");
    });
    localStorage.setItem("luar-lang", lang);
    showRelease(release || { href: FALLBACK, version: "", label: "looking" });
}

function menu(open) {
    $("#lm").hidden = !open;
    $("#lb").setAttribute("aria-expanded", open ? "true" : "false");
}

function buildLangs() {
    const box = $("#lm");
    LANGS.forEach((code) => {
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.lang = code;
        button.textContent = NAMES[code];
        button.addEventListener("click", () => applyLang(code));
        box.appendChild(button);
    });
}

function showRelease(state) {
    const copy = COPY[lang];
    document.querySelectorAll("a.download").forEach((node) => {
        node.href = state.href;
    });
    document.querySelectorAll(".release-meta").forEach((node) => {
        node.textContent = state.version ? `${copy.latest} ${state.version}` : copy[state.label];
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

function D(x, y, r, fill = "#defbac") {
    g.fillStyle = fill;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
}

function Ln(...points) {
    g.beginPath();
    for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
    g.stroke();
}

function startRibbons() {
    const ribbons = [...document.querySelectorAll(".ribbon canvas")].map((canvas, index) => ({
        canvas,
        ctx: canvas.getContext("2d"),
        phase: index * 1.7,
        dir: index ? -1 : 1,
    }));
    const paint = (time) => {
        ribbons.forEach((ribbon) => paintRibbon(ribbon, time));
        if (!reduceMotion) requestAnimationFrame(paint);
    };
    paint(0);
    addEventListener("resize", () => paint(performance.now()));
}

function paintRibbon(ribbon, time) {
    const canvas = ribbon.canvas;
    const ctx = canvas.getContext("2d");
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const ratio = devicePixelRatio || 1;
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const t = reduceMotion ? 1600 + ribbon.phase * 500 : time;
    const mid = height / 2;
    ctx.strokeStyle = "#defbac";
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.moveTo(0, 7);
    ctx.lineTo(width, 7);
    ctx.moveTo(0, height - 7);
    ctx.lineTo(width, height - 7);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    for (let x = 0; x <= width; x += 8) {
        const y = mid + Math.sin(x / 46 + t / 700 * ribbon.dir + ribbon.phase) * (height * 0.22);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.stroke();
    const moons = Math.max(7, Math.ceil(width / 140));
    for (let i = 0; i < moons; i += 1) {
        const travel = ((t / 28) * ribbon.dir + i * (width / moons) + ribbon.phase * 40) % (width + 40);
        const x = travel < 0 ? travel + width + 40 : travel - 20;
        const y = mid + Math.sin(x / 46 + t / 700 * ribbon.dir + ribbon.phase) * (height * 0.22);
        const r = 5 + (i % 3);
        ctx.fillStyle = "#defbac";
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 7);
        ctx.fill();
        ctx.fillStyle = "#1e1e1e";
        ctx.beginPath();
        ctx.arc(x + r * 0.45 * ribbon.dir, y - 0.6, r * 0.78, 0, 7);
        ctx.fill();
    }
    const eclipse = ((t / 18) * ribbon.dir + ribbon.phase * 80) % (width + 60);
    const ex = eclipse < 0 ? eclipse + width + 60 : eclipse - 30;
    ctx.strokeStyle = "#defbac";
    ctx.beginPath();
    ctx.arc(ex, mid, 11, 0, 7);
    ctx.stroke();
    ctx.setLineDash([3, 7]);
    ctx.beginPath();
    ctx.arc(ex, mid, 17 + Math.sin(t / 240) * 2, 0, 7);
    ctx.stroke();
    ctx.setLineDash([]);
}

function bindNav() {
    const sections = [...document.querySelectorAll("section")];
    const dots = $("#dots");
    sections.forEach((section, index) => {
        const link = document.createElement("a");
        link.href = `#${section.id}`;
        link.setAttribute("aria-label", String(index + 1));
        dots.appendChild(link);
    });
    const paint = () => {
        const max = document.body.scrollHeight - innerHeight;
        $("#moon").style.setProperty("--p", String(0.15 + 0.85 * Math.min(1, max <= 0 ? 0 : scrollY / max)));
        let current = 0;
        sections.forEach((section, index) => {
            if (section.getBoundingClientRect().top < innerHeight / 2) current = index;
        });
        [...dots.children].forEach((link, index) => {
            link.className = index === current ? "on" : "";
        });
    };
    addEventListener("scroll", paint, { passive: true });
    paint();
}

function startGame() {
    const canvas = $("#pc");
    const ctx = canvas.getContext("2d");
    const height = () => canvas.clientHeight || 420;
    const width = () => canvas.clientWidth;
    const actors = [0.18, 0.82].map((u) => ({ x: u, y: 0.62, tx: u, ty: 0.62, joy: 0 }));
    let stock = 0;
    let shots = [];
    let toss = [];
    let sparks = [];
    let frame = 0;
    let drag = null;
    let code = "";
    let used = 0;
    const near = () => Math.hypot((actors[0].x - actors[1].x) * width(), (actors[0].y - actors[1].y) * height()) < 140;
    const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
    const setText = (node, value) => {
        if (node.textContent !== value) node.textContent = value;
    };
    [0, 1].forEach((index) => {
        $(`#b${index}`).onclick = () => {
            if (stock < 8) return;
            stock -= 8;
            actors[index].joy = -8;
            shots.push({ i: index, t: 0 });
        };
    });
    $("#bm").onclick = () => {
        used = 1;
        const together = near();
        actors.forEach((actor, index) => {
            actor.tx = together ? [0.18, 0.82][index] : 0.5 + (index ? 55 : -55) / width();
            actor.ty = 0.62;
        });
    };
    const point = (event) => {
        const box = canvas.getBoundingClientRect();
        return [(event.clientX - box.left) / box.width, (event.clientY - box.top) / height()];
    };
    canvas.onpointerdown = (event) => {
        const [u, v] = point(event);
        drag = actors.find((actor) => Math.hypot((actor.x - u) * width(), (actor.y - v) * height()) < 55) || null;
        if (drag) {
            used = 1;
            canvas.setPointerCapture(event.pointerId);
        }
    };
    canvas.onpointermove = (event) => {
        if (!drag) return;
        let [u, v] = point(event);
        const other = actors[1 - actors.indexOf(drag)];
        const dx = (u - other.x) * width();
        const dy = (v - other.y) * height();
        const dist = Math.hypot(dx, dy) || 1;
        if (dist < 90) {
            u = other.x + (dx / dist) * 90 / width();
            v = other.y + (dy / dist) * 90 / height();
        }
        drag.tx = clamp(u, 0.1, 0.9);
        drag.ty = clamp(v, 0.4, 0.76);
    };
    canvas.onpointerup = canvas.onpointercancel = () => {
        drag = null;
    };
    const loop = () => {
        frame += 1;
        const w = width();
        const h = height();
        const ratio = devicePixelRatio || 1;
        const together = near();
        const game = COPY[lang].game;
        if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
            canvas.width = Math.round(w * ratio);
            canvas.height = Math.round(h * ratio);
        }
        g = ctx;
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        ctx.clearRect(0, 0, w, h);
        ctx.strokeStyle = "#defbac";
        ctx.lineWidth = 2;
        ctx.textAlign = "center";
        for (let i = 0; i < 50; i += 1) {
            ctx.globalAlpha = 0.4 + 0.3 * Math.sin(frame / 30 + i);
            D((i * 137) % w, (i * 71) % 230 + 8, 1.3);
        }
        for (let i = 0; i < 5; i += 1) {
            const path = [];
            for (let u = 0; u <= w + 20; u += 20) path.push(u, h * 0.84 + i * 14 + Math.sin(u / 45 + frame / 50 + i) * 5);
            ctx.globalAlpha = 0.5 - i * 0.08;
            Ln(...path);
        }
        ctx.globalAlpha = 1;
        [[-48, 10, 24], [0, -6, 36], [46, 10, 26], [0, 14, 30]].forEach(([a, b, q]) => D(w / 2 + a, 70 + b, q));
        ctx.fillStyle = "#1e1e1e";
        ctx.font = "700 13px monospace";
        ctx.fillText(code, w / 2, 82);
        actors.forEach((actor) => {
            actor.x += (actor.tx - actor.x) * 0.14;
            actor.y += (actor.ty - actor.y) * 0.14;
            actor.joy *= 0.93;
        });
        const at = (index) => [actors[index].x * w, actors[index].y * h + Math.sin(frame / 28 + index * 3) * 4];
        if (together) {
            if (frame % 3 === 0) stock += 1;
            if (frame % 6 === 0) {
                const index = (frame / 6) & 1;
                toss.push({ i: index, t: 0, h: (index ? -30 : 75) + rnd(35) });
            }
            const mx = ((actors[0].x + actors[1].x) * w) / 2;
            const my = ((actors[0].y + actors[1].y) * h) / 2;
            for (let k = 0; k < 3; k += 1) {
                const q = (frame + k * 30) % 90;
                ctx.globalAlpha = (1 - q / 90) * 0.5;
                ctx.beginPath();
                ctx.arc(mx, my, 50 + q, 0, 7);
                ctx.stroke();
            }
            ctx.globalAlpha = 1;
        }
        toss = toss.filter((item) => {
            item.t += 0.03;
            const [a, b] = at(item.i);
            const [u, v] = at(1 - item.i);
            D(a + (u - a) * item.t, b + (v - b) * item.t - Math.sin(item.t * 3.14) * item.h, 5);
            return item.t < 1;
        });
        shots = shots.filter((item) => {
            const [a, b] = at(item.i);
            const [u, v] = at(1 - item.i);
            const cy = 150 - (b + v) / 2;
            const old = item.t;
            item.t += 0.012;
            if (old < 0.5 && item.t >= 0.5) code = [0, 1, 2].map(() => rnd(256).toString(16).padStart(2, "0")).join(" ");
            for (let k = 0; k < 5; k += 1) {
                const q = Math.max(0, item.t - k * 0.022);
                const m = 1 - q;
                D(m * m * a + 2 * q * m * (w / 2) + q * q * u, m * m * b + 2 * q * m * cy + q * q * v, 9 - k * 1.6);
            }
            if (item.t < 1) return true;
            actors[1 - item.i].joy = 14;
            for (let k = 0; k < 10; k += 1) sparks.push({ x: u, y: v, q: k * 0.628, t: 0 });
            return false;
        });
        sparks = sparks.filter((item) => {
            item.t += 1;
            D(item.x + Math.cos(item.q) * (28 + item.t * 2), item.y + Math.sin(item.q) * (28 + item.t * 2), 3 * (1 - item.t / 24));
            return item.t < 23;
        });
        actors.forEach((actor, index) => {
            const [a, b] = at(index);
            const q = 28 + actor.joy * 0.5;
            const incoming = shots.find((item) => item.i !== index);
            const value = stock + 8 * shots.filter((item) => item.i !== index).length;
            const dots = Math.min(16, (value / 8) | 0);
            for (let k = 0; k < dots; k += 1) {
                const angle = frame / 90 + (k * 6.283) / dots;
                D(a + Math.cos(angle) * 46, b + Math.sin(angle) * 46, 3);
            }
            if (!used) {
                ctx.beginPath();
                ctx.arc(a, b, 58 + Math.sin(frame / 12) * 4, 0, 7);
                ctx.setLineDash([4, 8]);
                ctx.stroke();
                ctx.setLineDash([]);
            }
            if (index) {
                D(a - 18, b - 22, 10);
                D(a + 18, b - 22, 10);
            } else {
                Ln(a, b - q, a, b - q - 12);
                D(a, b - q - 14, 5);
            }
            D(a, b, q);
            const lx = index ? -3 : 3;
            const ly = incoming ? -3 : 0;
            D(a - 9 + lx, b - 4 + ly, 4, "#1e1e1e");
            D(a + 9 + lx, b - 4 + ly, 4, "#1e1e1e");
            ctx.fillStyle = "#1e1e1e";
            ctx.beginPath();
            if (actor.joy > 2) ctx.arc(a, b + 7, 8, 0, 3.14);
            else ctx.ellipse(a, b + 10, 5, 2, 0, 0, 7);
            ctx.fill();
            ctx.font = "600 15px Onest";
            ctx.fillStyle = "#defbac";
            ctx.fillText(`${game.n[index]}  ❍ ${value}`, a, b + 68);
        });
        [0, 1].forEach((index) => {
            const button = $(`#b${index}`);
            setText(button, `${game.to[index]}  −8 ❍`);
            button.disabled = stock < 8;
        });
        setText($("#bm"), together ? game.part : game.meet);
        requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
}

buildLangs();
startRibbons();
bindNav();
applyLang(lang);
loadRelease();
startGame();

document.addEventListener("click", (event) => {
    const choice = event.target.closest("[data-lang]");
    if (choice) applyLang(choice.dataset.lang);
    menu(event.target.id === "lb" && $("#lm").hidden);
});
addEventListener("keydown", (event) => {
    if (event.key === "Escape") menu(false);
});
document.querySelectorAll("a.repo").forEach((node) => {
    node.href = REPO;
});
