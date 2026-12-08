import type { ReadingPassage } from '../types';

export const A2_PASSAGES: readonly ReadingPassage[] = [
  // ── 1. Animals & Nature (A2) ───────────────────────────────────────────────
  {
    id: 'read-a2-01',
    slug: 'journey-of-the-monarch-butterfly',
    level: 'A2',
    theme: 'animals_nature',
    emoji: '🦋',
    titleEn: 'Journey of the Monarch Butterfly',
    titleTr: 'Kral Kelebeğinin Büyük Yolculuğu',
    sentences: [
      'Every autumn, millions of bright orange and black monarch butterflies begin one of the most amazing journeys in nature.',
      'Even though each butterfly weighs less than a single paperclip, it can fly more than four thousand kilometers from Canada and the northern United States all the way to warm mountain forests in Mexico.',
      'Because winter is too cold in the north, the butterflies must travel south to survive.',
      'During the long flight, they use the sun like a natural compass to stay on the right path.',
      'Along the way, they stop in colorful gardens to drink sweet nectar from wildflowers for energy.',
      'When they finally arrive in the quiet pine forests of Mexico, thousands of monarchs rest closely together on the same branches to stay warm.',
      'In spring, they wake up and begin flying north again, laying tiny eggs on milkweed plants for the next generation.',
    ],
    glossary: [
      {
        word: 'journeys',
        turkish: 'yolculuklar',
        exampleTr: 'Kral kelebekleri doğadaki en şaşırtıcı yolculuklardan birine başlar.',
      },
      {
        word: 'weighs',
        turkish: 'ağırlığındadır / tartar',
        exampleTr: 'Bir kelebek tek bir ataştan bile daha hafiftir.',
      },
      {
        word: 'survive',
        turkish: 'hayatta kalmak',
        exampleTr: 'Kışın soğuğundan kurtulup hayatta kalmak için güneye uçarlar.',
      },
      {
        word: 'compass',
        turkish: 'pusula',
        exampleTr: 'Yönlerini bulmak için güneşi doğal bir pusula gibi kullanırlar.',
      },
      {
        word: 'nectar',
        turkish: 'çiçek özü / nektar',
        exampleTr: 'Enerji kazanmak için kır çiçeklerinden tatlı nektar içerler.',
      },
      {
        word: 'generation',
        turkish: 'nesil / kuşak',
        exampleTr: 'Yeni nesil için bitkilere minik yumurtalar bırakırlar.',
      },
    ],
    questions: [
      {
        id: 'read-a2-01-q1',
        type: 'main_idea',
        promptEn: 'What is the passage mainly about?',
        promptTr: 'Bu parça temel olarak ne hakkındadır?',
        options: [
          'How to plant wildflowers in a small backyard',
          'The incredible long-distance migration of monarch butterflies',
          'Why pine trees grow faster in Canada',
          'How paperclips are made in factories',
        ],
        correctIndex: 1,
        explanationTr:
          'Parça, kral kelebeklerinin binlerce kilometrelik olağanüstü göç yolculuğunu anlatır.',
      },
      {
        id: 'read-a2-01-q2',
        type: 'detail',
        promptEn: 'How do monarch butterflies stay on the right path while flying south?',
        promptTr: 'Kral kelebekleri güneye uçarken doğru yolda kalmak için ne kullanır?',
        options: [
          'They follow large airplanes.',
          'They use the sun like a natural compass.',
          'They listen to mountain birds.',
          'They swim across wide rivers.',
        ],
        correctIndex: 1,
        explanationTr:
          'Metinde güneşi doğal bir pusula gibi kullandıkları ("use the sun like a natural compass") belirtilir.',
      },
      {
        id: 'read-a2-01-q3',
        type: 'true_false',
        promptEn: 'True or False: Monarch butterflies weigh more than a heavy book.',
        promptTr: 'Doğru mu Yanlış mı: Kral kelebekleri ağır bir kitaptan daha ağırdır.',
        options: ['True', 'False'],
        correctIndex: 1,
        explanationTr:
          'Yanlış! Her kelebek tek bir ataştan bile daha hafiftir ("weighs less than a single paperclip").',
      },
      {
        id: 'read-a2-01-q4',
        type: 'vocab_in_context',
        promptEn: 'In the passage, what does "survive" mean?',
        promptTr: 'Parçada "survive" kelimesi ne anlama gelir?',
        options: [
          'To stay alive through difficult conditions',
          'To sleep during the sunny afternoon',
          'To change wing colors in autumn',
          'To build a wooden nest',
        ],
        correctIndex: 0,
        explanationTr:
          '"Survive" zorlu koşullarda hayatta kalmak demektir; kelebekler soğuk kıştan kurtulmak için göç eder.',
      },
      {
        id: 'read-a2-01-q5',
        type: 'sequence',
        promptEn: 'What do the butterflies do right AFTER they wake up in spring?',
        promptTr: 'Kelebekler ilkbaharda uyandıktan hemen SONRA ne yaparlar?',
        options: [
          'They fly back to Mexico for winter.',
          'They rest closely together on pine branches.',
          'They begin flying north and lay tiny eggs on milkweed plants.',
          'They hide inside paper boxes.',
        ],
        correctIndex: 2,
        explanationTr:
          'İlkbaharda uyanıp tekrar kuzeye uçmaya başlar ve yeni nesil için sütotu (milkweed) bitkilerine yumurta bırakırlar.',
      },
    ],
    reflectionPromptEn: 'If you could travel to any warm place in nature like a monarch butterfly, where would you go?',
    reflectionPromptTr: 'Bir kral kelebeği gibi doğadaki herhangi bir sıcak yere uçabilsen, nereye gitmek isterdin?',
  },

  {
    id: 'read-a2-02',
    slug: 'glowing-ocean-secrets',
    level: 'A2',
    theme: 'animals_nature',
    emoji: '🌊',
    titleEn: 'Glowing Ocean Secrets',
    titleTr: 'Parlayan Okyanusun Sırları',
    sentences: [
      'Deep under the ocean surface, sunlight disappears completely and the water becomes darker than a moonless midnight.',
      'You might think nothing can shine down there, yet many sea creatures make their very own magic light!',
      'Scientists call this natural glow "bioluminescence."',
      'Inside the bodies of certain jellyfish, squids, and deep-sea fish, two special chemicals mix together and create a soft blue or green light without producing any heat.',
      'Animals use their living lanterns in clever ways.',
      'Some fish flash a bright sparkle to scare away hungry predators, while others wave a glowing lure to attract dinner.',
      'Even near warm beaches at night, millions of tiny plankton can light up like electric blue stars whenever gentle waves crash onto the shore.',
      'The ocean holds secrets far brighter than we ever imagined!',
    ],
    glossary: [
      {
        word: 'surface',
        turkish: 'yüzey',
        exampleTr: 'Okyanus yüzeyinin çok altında güneş ışığı tamamen kaybolur.',
      },
      {
        word: 'creatures',
        turkish: 'canlılar / yaratıklar',
        exampleTr: 'Birçok deniz canlısı kendi ışığını üretebilir.',
      },
      {
        word: 'bioluminescence',
        turkish: 'biyolüminesans (canlıların ışık üretmesi)',
        exampleTr: 'Bilim insanları bu doğal parıltıya biyolüminesans der.',
      },
      {
        word: 'lanterns',
        turkish: 'fenerler',
        exampleTr: 'Hayvanlar canlı fenerlerini akıllıca kullanır.',
      },
      {
        word: 'predators',
        turkish: 'avcılar / yırtıcı hayvanlar',
        exampleTr: 'Bazı balıklar aç yırtıcıları korkutmak için parlak ışık saçar.',
      },
      {
        word: 'plankton',
        turkish: 'plankton (mikroskobik deniz canlıları)',
        exampleTr: 'Milyonlarca minik plankton dalgalarda mavi yıldızlar gibi parlar.',
      },
    ],
    questions: [
      {
        id: 'read-a2-02-q1',
        type: 'main_idea',
        promptEn: 'What is the main idea of this passage?',
        promptTr: 'Bu parçanın ana fikri nedir?',
        options: [
          'Deep ocean water is always warm and sunny.',
          'Many ocean creatures create their own light for survival and wonder.',
          'Only jellyfish can swim near beaches.',
          'Scientists are building underwater lamps.',
        ],
        correctIndex: 1,
        explanationTr:
          'Parça, birçok deniz canlısının biyolüminesans sayesinde kendi ışığını üretip bunu farklı amaçlarla kullandığını anlatır.',
      },
      {
        id: 'read-a2-02-q2',
        type: 'detail',
        promptEn: 'What color is the light usually created by bioluminescence in the ocean?',
        promptTr: 'Okyanustaki biyolüminesans ışığı genellikle hangi renktedir?',
        options: [
          'Bright red or orange',
          'Soft blue or green',
          'Dark brown or gray',
          'Pink or purple',
        ],
        correctIndex: 1,
        explanationTr:
          'Metinde "create a soft blue or green light without producing any heat" denir.',
      },
      {
        id: 'read-a2-02-q3',
        type: 'true_false',
        promptEn: 'True or False: The light made by glowing sea creatures feels very hot.',
        promptTr: 'Doğru mu Yanlış mı: Parlayan deniz canlılarının ürettiği ışık çok sıcaktır.',
        options: ['True', 'False'],
        correctIndex: 1,
        explanationTr:
          'Yanlış! Bu ışık hiç ısı üretmeden ("without producing any heat") oluşur.',
      },
      {
        id: 'read-a2-02-q4',
        type: 'vocab_in_context',
        promptEn: 'In the passage, what are "predators"?',
        promptTr: 'Parçada "predators" kelimesi ne anlama gelir?',
        options: [
          'Animals that hunt and eat other animals',
          'Small plants that grow on rocks',
          'Scientists who study deep water',
          'Gentle waves on a sandy beach',
        ],
        correctIndex: 0,
        explanationTr:
          '"Predators" başka hayvanları avlayan yırtıcı hayvanlar demektir.',
      },
      {
        id: 'read-a2-02-q5',
        type: 'sequence',
        promptEn: 'What happens RIGHT AFTER two special chemicals mix inside a glowing sea creature?',
        promptTr: 'Parlayan bir deniz canlısının içinde iki özel kimyasal karıştıktan hemen SONRA ne olur?',
        options: [
          'The water freezes immediately.',
          'They create a soft blue or green light.',
          'The animal swims to the beach.',
          'Sunlight reaches the ocean floor.',
        ],
        correctIndex: 1,
        explanationTr:
          'İki özel kimyasal karıştığında ısı üretmeden yumuşak mavi veya yeşil bir ışık oluşur.',
      },
    ],
    reflectionPromptEn: 'Would you like to see glowing blue waves on a beach at night? How would it make you feel?',
    reflectionPromptTr: 'Gece sahilde mavi parlayan dalgaları görmek ister miydin? Bu seni nasıl hissettirirdi?',
  },

  // ── 2. Science & Space (A2) ────────────────────────────────────────────────
  {
    id: 'read-a2-03',
    slug: 'girls-robotics-club',
    level: 'A2',
    theme: 'science_space',
    emoji: '🤖',
    titleEn: "Girls' Robotics Club",
    titleTr: 'Kızlar Robotik Kulübü',
    sentences: [
      'Every Wednesday after school, the science room buzzes with excitement because it is time for the Girls’ Robotics Club.',
      'Ten-year-old Duru and her teammate İpek were building a small rolling robot named Sunny for the school invention fair.',
      'Their goal was ambitious: Sunny had to follow a black tape track, stop before a red block, and deliver a paper message.',
      'At first, Sunny kept spinning in wild circles whenever they pressed the start button, which made everyone laugh.',
      'Instead of giving up, Duru checked the wheel motors carefully while İpek tested each line of code on the tablet.',
      'Finally, they discovered that one wire was plugged into the wrong port.',
      'After they fixed the cable, Sunny rolled smoothly along the track and stopped neatly at the finish line.',
      'The teammates cheered because every mistake had taught them how to think like real engineers!',
    ],
    glossary: [
      {
        word: 'buzzes',
        turkish: 'cıvıl cıvıl olmak / hareketlenmek',
        exampleTr: 'Her çarşamba fen odası heyecanla cıvıl cıvıl olur.',
      },
      {
        word: 'ambitious',
        turkish: 'iddialı / büyük hedefli',
        exampleTr: 'Hedefleri oldukça iddialıydı.',
      },
      {
        word: 'deliver',
        turkish: 'teslim etmek',
        exampleTr: 'Robotun kağıt bir mesajı teslim etmesi gerekiyordu.',
      },
      {
        word: 'spinning',
        turkish: 'kendi etrafında dönmek',
        exampleTr: 'Başta Sunny sürekli çılgın daireler çizerek dönüyordu.',
      },
      {
        word: 'plugged',
        turkish: 'takılı / bağlı',
        exampleTr: 'Bir kablonun yanlış girişe takılı olduğunu fark ettiler.',
      },
      {
        word: 'engineers',
        turkish: 'mühendisler',
        exampleTr: 'Her hata onlara gerçek mühendisler gibi düşünmeyi öğretti.',
      },
    ],
    questions: [
      {
        id: 'read-a2-03-q1',
        type: 'main_idea',
        promptEn: 'What is the main theme of this story?',
        promptTr: 'Bu hikayenin ana konusu nedir?',
        options: [
          'Two girls solving a robotics problem through teamwork and patience',
          'How to paint a science classroom yellow',
          'Why tablets should stay at home',
          'A robot that cooks dinner for a school',
        ],
        correctIndex: 0,
        explanationTr:
          'Hikaye, Duru ve İpek’in takım çalışması ve sabırla robotlarındaki sorunu çözmelerini anlatır.',
      },
      {
        id: 'read-a2-03-q2',
        type: 'detail',
        promptEn: 'What caused Sunny to spin in wild circles at first?',
        promptTr: 'Başlangıçta Sunny’nin daireler çizip dönmesine ne sebep oluyordu?',
        options: [
          'The battery was completely empty.',
          'One wire was plugged into the wrong port.',
          'The black tape was too sticky.',
          'The tablet screen was cracked.',
        ],
        correctIndex: 1,
        explanationTr:
          'Metinde bir kablonun yanlış porta takılı olduğunu keşfettikleri ("one wire was plugged into the wrong port") yazıyor.',
      },
      {
        id: 'read-a2-03-q3',
        type: 'true_false',
        promptEn: 'True or False: Duru and İpek gave up when Sunny did not work on the first try.',
        promptTr: 'Doğru mu Yanlış mı: Sunny ilk denemede çalışmayınca Duru ve İpek pes etti.',
        options: ['True', 'False'],
        correctIndex: 1,
        explanationTr:
          'Yanlış! Pes etmek yerine ("Instead of giving up") motorları ve kodları dikkatle kontrol ettiler.',
      },
      {
        id: 'read-a2-03-q4',
        type: 'vocab_in_context',
        promptEn: 'What does "ambitious" mean in "Their goal was ambitious"?',
        promptTr: '"Their goal was ambitious" cümlesindeki "ambitious" ne anlama gelir?',
        options: [
          'Very easy and boring',
          'Big, challenging, and exciting to achieve',
          'Broken and old',
          'Quiet and slow',
        ],
        correctIndex: 1,
        explanationTr:
          '"Ambitious" iddialı, zorlayıcı ama ulaşması heyecan verici büyük hedef demektir.',
      },
      {
        id: 'read-a2-03-q5',
        type: 'sequence',
        promptEn: 'What happened right BEFORE Sunny rolled smoothly to the finish line?',
        promptTr: 'Sunny bitiş çizgisine pürüzsüzce ilerlemeden hemen ÖNCE ne oldu?',
        options: [
          'They fixed the cable in the right port.',
          'They went home on Tuesday.',
          'They threw away the red block.',
          'They built a second robot.',
        ],
        correctIndex: 0,
        explanationTr:
          'Yanlış kabloyu düzelttikten hemen sonra ("After they fixed the cable") Sunny yolu başarıyla tamamladı.',
      },
    ],
    reflectionPromptEn: 'If you could invent a helpful robot for your home or school, what job would it do?',
    reflectionPromptTr: 'Evin veya okulun için yardımsever bir robot icat edebilsen, ne iş yapmasını isterdin?',
  },

  // ── 3. Culture & World (A2) ────────────────────────────────────────────────
  {
    id: 'read-a2-04',
    slug: 'floating-boats-in-thailand',
    level: 'A2',
    theme: 'culture_world',
    emoji: '🛶',
    titleEn: 'Floating Boats in Thailand',
    titleTr: 'Tayland’daki Yüzen Pazar Tekneleri',
    sentences: [
      'Early in the morning near Bangkok, Thailand, the busiest market does not sit on a street—it floats right on the water!',
      'Narrow wooden boats glide smoothly along shady canals while colorful umbrellas protect the sellers from the warm tropical sun.',
      'Each boat looks like a floating rainbow filled with fresh mangoes, sweet pineapples, green coconuts, and fragrant pink lotus flowers.',
      'Some sellers even have tiny charcoal stoves inside their boats so they can cook hot noodle soup right on the canal!',
      'When a shopper standing on the wooden bridge wants a snack, the seller paddles closer and passes the food up in a woven basket attached to a long bamboo pole.',
      'Families and travelers love visiting the floating markets because they can taste delicious local food while listening to the gentle splash of wooden oars.',
    ],
    glossary: [
      {
        word: 'glide',
        turkish: 'süzülmek / kayarak ilerlemek',
        exampleTr: 'Dar ahşap tekneler kanallarda pürüzsüzce süzülür.',
      },
      {
        word: 'canals',
        turkish: 'su kanalları',
        exampleTr: 'Pazar gölgeli su kanallarının üzerinde kurulur.',
      },
      {
        word: 'fragrant',
        turkish: 'güzel kokulu',
        exampleTr: 'Tekneler güzel kokulu pembe nilüfer çiçekleriyle doludur.',
      },
      {
        word: 'paddles',
        turkish: 'kürek çeker',
        exampleTr: 'Satıcı köprüdeki müşteriye doğru kürek çeker.',
      },
      {
        word: 'woven',
        turkish: 'örgü / hasır',
        exampleTr: 'Yiyecekleri uzun bambu sopaya bağlı hasır bir sepetle uzatırlar.',
      },
      {
        word: 'oars',
        turkish: 'kürekler',
        exampleTr: 'Ahşap küreklerin yumuşak su şıpırtısını dinlerler.',
      },
    ],
    questions: [
      {
        id: 'read-a2-04-q1',
        type: 'main_idea',
        promptEn: 'What is this passage mainly about?',
        promptTr: 'Bu parça temel olarak ne hakkındadır?',
        options: [
          'Thailand’s lively floating boat markets on water canals',
          'How to build a big metal ship in Europe',
          'Why mangoes only grow in cold mountains',
          'A quiet library in Bangkok',
        ],
        correctIndex: 0,
        explanationTr:
          'Parça, Tayland’da su kanalları üzerinde kurulan renkli yüzen pazar teknelerini anlatır.',
      },
      {
        id: 'read-a2-04-q2',
        type: 'detail',
        promptEn: 'How do sellers pass food up to shoppers standing on a wooden bridge?',
        promptTr: 'Satıcılar ahşap köprüde duran müşterilere yiyecekleri nasıl uzatır?',
        options: [
          'They throw the fruit into the air.',
          'They use a woven basket attached to a long bamboo pole.',
          'They climb up a tall rope ladder.',
          'They send it with a flying drone.',
        ],
        correctIndex: 1,
        explanationTr:
          'Uzun bir bambu sopaya bağlı hasır sepet ("a woven basket attached to a long bamboo pole") kullanırlar.',
      },
      {
        id: 'read-a2-04-q3',
        type: 'true_false',
        promptEn: 'True or False: Some boat sellers cook hot noodle soup right inside their boats.',
        promptTr: 'Doğru mu Yanlış mı: Bazı satıcılar teknelerinin içinde sıcak erişte çorbası pişirir.',
        options: ['True', 'False'],
        correctIndex: 0,
        explanationTr:
          'Doğru! Bazı satıcıların teknelerinde küçük kömür ocakları vardır ve sıcak erişte çorbası pişirirler.',
      },
      {
        id: 'read-a2-04-q4',
        type: 'vocab_in_context',
        promptEn: 'What does "fragrant" mean in "fragrant pink lotus flowers"?',
        promptTr: '"Fragrant pink lotus flowers" ifadesindeki "fragrant" ne anlama gelir?',
        options: [
          'Having a pleasant, sweet smell',
          'Being very heavy and hard',
          'Making a loud musical sound',
          'Growing under thick ice',
        ],
        correctIndex: 0,
        explanationTr:
          '"Fragrant" hoş ve güzel kokulu demektir.',
      },
      {
        id: 'read-a2-04-q5',
        type: 'sequence',
        promptEn: 'What does a seller do RIGHT BEFORE passing food up in the woven basket?',
        promptTr: 'Satıcı hasır sepetteki yiyeceği yukarı uzatmadan hemen ÖNCE ne yapar?',
        options: [
          'The seller closes the umbrella and sleeps.',
          'The seller paddles the boat closer to the bridge.',
          'The seller leaves the canal for the sea.',
          'The seller buys a new bridge.',
        ],
        correctIndex: 1,
        explanationTr:
          'Müşteri bir atıştırmalık istediğinde satıcı önce köprüye yaklaşmak için kürek çeker ("paddles closer").',
      },
    ],
    reflectionPromptEn: 'If you visited a floating market, what fruit or snack would you want to buy from a boat?',
    reflectionPromptTr: 'Yüzen bir pazara gitsen, tekneden hangi meyveyi ya da atıştırmalığı almak isterdin?',
  },

  {
    id: 'read-a2-05',
    slug: 'games-kids-played-in-ancient-egypt',
    level: 'A2',
    theme: 'culture_world',
    emoji: '🏺',
    titleEn: 'Games Kids Played in Ancient Egypt',
    titleTr: 'Antik Mısır’da Çocukların Oynadığı Oyunlar',
    sentences: [
      'Did you know that children living in Ancient Egypt over four thousand years ago loved playing games just like kids do today?',
      'Of course, they did not have video consoles or smartphones, so they made creative toys from wood, clay, and river reeds.',
      'Archaeologists have discovered painted wooden dolls, spinning tops, and carved toy lions with moving jaws!',
      'One of the most popular board games was called "Senet."',
      'Two players moved small game pieces across thirty squares on a decorated board, tossing flat wooden sticks instead of modern dice to see how far they could go.',
      'Outside in the warm sunshine, children also played leapfrog, tug-of-war, and juggling games with stuffed leather balls.',
      'Even though thousands of years have passed, laughter and friendly competition have always been part of growing up.',
    ],
    glossary: [
      {
        word: 'reeds',
        turkish: 'kamışlar / sazlar',
        exampleTr: 'Çocuklar oyuncaklarını ahşap, kil ve nehir kamışlarından yapardı.',
      },
      {
        word: 'archaeologists',
        turkish: 'arkeologlar',
        exampleTr: 'Arkeologlar boyalı ahşap bebekler ve topaçlar bulmuştur.',
      },
      {
        word: 'carved',
        turkish: 'oyulmuş',
        exampleTr: 'Çenesi hareket eden oyma oyuncak aslanlar bile vardı.',
      },
      {
        word: 'tossing',
        turkish: 'havaya atmak',
        exampleTr: 'Modern zar yerine düz tahta çubukları havaya atarlardı.',
      },
      {
        word: 'juggling',
        turkish: 'jonglörlük / top çevirme',
        exampleTr: 'Dışarıda deri toplarla top çevirme oyunları oynarlardı.',
      },
      {
        word: 'competition',
        turkish: 'yarışma / rekabet',
        exampleTr: 'Kahkaha ve dostça yarışma her çağda büyümenin bir parçası olmuştur.',
      },
    ],
    questions: [
      {
        id: 'read-a2-05-q1',
        type: 'main_idea',
        promptEn: 'What is the passage mainly about?',
        promptTr: 'Bu parça temel olarak ne hakkındadır?',
        options: [
          'How pyramids were built out of stone',
          'The fun toys and games children played in Ancient Egypt',
          'Why smartphones are better than board games',
          'Animals that lived near the Nile River',
        ],
        correctIndex: 1,
        explanationTr:
          'Parça, Antik Mısır’daki çocukların oynadığı yaratıcı oyuncakları ve oyunları anlatır.',
      },
      {
        id: 'read-a2-05-q2',
        type: 'detail',
        promptEn: 'What did players toss instead of modern dice when playing Senet?',
        promptTr: 'Senet oynarken oyuncular modern zar yerine ne atarlardı?',
        options: [
          'Small gold coins',
          'Flat wooden sticks',
          'Leather balls',
          'Painted clay cups',
        ],
        correctIndex: 1,
        explanationTr:
          'Metinde "tossing flat wooden sticks instead of modern dice" (modern zar yerine düz tahta çubuklar atarak) denir.',
      },
      {
        id: 'read-a2-05-q3',
        type: 'true_false',
        promptEn: 'True or False: The Ancient Egyptian board game Senet had thirty squares.',
        promptTr: 'Doğru mu Yanlış mı: Antik Mısır kutu oyunu Senet’in otuz karesi vardı.',
        options: ['True', 'False'],
        correctIndex: 0,
        explanationTr:
          'Doğru! "Two players moved small game pieces across thirty squares on a decorated board."',
      },
      {
        id: 'read-a2-05-q4',
        type: 'vocab_in_context',
        promptEn: 'Who are "archaeologists" in the passage?',
        promptTr: 'Parçadaki "archaeologists" kimlerdir?',
        options: [
          'People who study the past by finding and examining ancient objects',
          'Teachers who coach outdoor ball games',
          'Artists who draw video games on computers',
          'Sailors who cross the ocean in wooden boats',
        ],
        correctIndex: 0,
        explanationTr:
          'Arkeologlar eski çağlardan kalan nesneleri bulup inceleyerek geçmişi araştıran uzmanlardır.',
      },
      {
        id: 'read-a2-05-q5',
        type: 'sequence',
        promptEn: 'Which type of games does the passage describe AFTER explaining the board game Senet?',
        promptTr: 'Parçada Senet kutu oyunu anlatıldıktan SONRA hangi oyunlardan bahsedilir?',
        options: [
          'Video console games',
          'Outdoor games like leapfrog, tug-of-war, and juggling',
          'Swimming races in winter',
          'Drawing maps on paper',
        ],
        correctIndex: 1,
        explanationTr:
          'Senet’ten sonra güneşli havada dışarıda oynanan birdirbir, halat çekme ve top çevirme oyunları anlatılır.',
      },
    ],
    reflectionPromptEn: 'Which Ancient Egyptian game—Senet, spinning tops, or juggling—would you like to try with a friend?',
    reflectionPromptTr: 'Antik Mısır oyunlarından hangisini (Senet, topaç ya da top çevirme) bir arkadaşınla denemek isterdin?',
  },

  // ── 4. Mystery & Adventure (A2) ────────────────────────────────────────────
  {
    id: 'read-a2-06',
    slug: 'camping-under-a-million-stars',
    level: 'A2',
    theme: 'mystery_adventure',
    emoji: '⛺',
    titleEn: 'Camping Under a Million Stars',
    titleTr: 'Bir Milyon Yıldızın Altında Kamp',
    sentences: [
      'Last summer, Naz and her parents drove into the quiet pine mountains far away from the bright city lights.',
      'Before sunset, they worked together to pitch their orange tent beside a clear mountain stream.',
      'While Dad cooked vegetable soup on a small camp stove, Naz collected smooth flat pebbles and listened to crickets singing in the tall grass.',
      'When night finally fell, Mom turned off the lantern and told Naz to look straight up.',
      'Naz gasped in wonder because the dark sky was sparkling with more stars than she had ever seen before!',
      'Using a star-map book, they spotted the Big Dipper and watched a bright shooting star streak silently across the Milky Way.',
      'Wrapped snugly inside her sleeping bag later, Naz promised herself she would never forget that magical mountain night.',
    ],
    glossary: [
      {
        word: 'pitch',
        turkish: 'kurmak (çadır)',
        exampleTr: 'Gün batımından önce turuncu çadırlarını birlikte kurdular.',
      },
      {
        word: 'stream',
        turkish: 'dere / akarsu',
        exampleTr: 'Çadırı berrak bir dağ deresinin yanına kurdular.',
      },
      {
        word: 'crickets',
        turkish: 'cırcır böcekleri',
        exampleTr: 'Naz uzun otların arasında öten cırcır böceklerini dinledi.',
      },
      {
        word: 'gasped',
        turkish: 'şaşkınlıkla nefesini tuttu',
        exampleTr: 'Naz gökyüzündeki yıldızları görünce hayranlıkla nefesini tuttu.',
      },
      {
        word: 'shooting star',
        turkish: 'kayan yıldız',
        exampleTr: 'Samanyolu boyunca süzülen parlak bir kayan yıldız izlediler.',
      },
      {
        word: 'snugly',
        turkish: 'sıcacık ve rahatça',
        exampleTr: 'Uyku tulumunun içine sıcacık sarıldı.',
      },
    ],
    questions: [
      {
        id: 'read-a2-06-q1',
        type: 'main_idea',
        promptEn: 'What is this story mainly about?',
        promptTr: 'Bu hikaye temel olarak ne hakkındadır?',
        options: [
          'Naz enjoying a magical family camping trip under a starry sky',
          'How to drive a car through city traffic',
          'A scary thunderstorm in the mountains',
          'Cooking vegetable soup at a restaurant',
        ],
        correctIndex: 0,
        explanationTr:
          'Hikaye, Naz’ın ailesiyle şehir ışıklarından uzakta yıldızlı gökyüzü altında geçirdiği büyülü kamp gecesini anlatır.',
      },
      {
        id: 'read-a2-06-q2',
        type: 'detail',
        promptEn: 'What did Mom do before telling Naz to look up at the night sky?',
        promptTr: 'Annesi, Naz’a gökyüzüne bakmasını söylemeden önce ne yaptı?',
        options: [
          'She pitched a second tent.',
          'She turned off the lantern.',
          'She went down to the stream.',
          'She started cooking breakfast.',
        ],
        correctIndex: 1,
        explanationTr:
          'Yıldızları daha net görebilmek için annesi feneri kapattı ("Mom turned off the lantern").',
      },
      {
        id: 'read-a2-06-q3',
        type: 'true_false',
        promptEn: 'True or False: They saw a shooting star streak across the Milky Way.',
        promptTr: 'Doğru mu Yanlış mı: Samanyolu’nda süzülen bir kayan yıldız gördüler.',
        options: ['True', 'False'],
        correctIndex: 0,
        explanationTr:
          'Doğru! "watched a bright shooting star streak silently across the Milky Way."',
      },
      {
        id: 'read-a2-06-q4',
        type: 'vocab_in_context',
        promptEn: 'What does "pitch their orange tent" mean?',
        promptTr: '"Pitch their orange tent" ifadesi ne anlama gelir?',
        options: [
          'To set up and build the tent for sleeping',
          'To paint the tent a new color',
          'To fold the tent and pack it away',
          'To throw the tent into a stream',
        ],
        correctIndex: 0,
        explanationTr:
          'Kamp yaparken "pitch a tent" çadır kurmak anlamına gelir.',
      },
      {
        id: 'read-a2-06-q5',
        type: 'sequence',
        promptEn: 'What was Naz doing WHILE Dad cooked vegetable soup?',
        promptTr: 'Babası sebze çorbası pişirirken Naz ne yapıyordu?',
        options: [
          'She was sleeping in her sleeping bag.',
          'She was collecting smooth pebbles and listening to crickets.',
          'She was reading a star-map book.',
          'She was driving back to the city.',
        ],
        correctIndex: 1,
        explanationTr:
          'Babası çorba pişirirken Naz düz çakıl taşları topluyor ve cırcır böceklerini dinliyordu.',
      },
    ],
    reflectionPromptEn: 'If you saw a bright shooting star tonight, what wish would you make?',
    reflectionPromptTr: 'Bu gece parlak bir kayan yıldız görsen, ne dilek tutardın?',
  },

  {
    id: 'read-a2-07',
    slug: 'the-map-in-grandmas-attic',
    level: 'A2',
    theme: 'mystery_adventure',
    emoji: '🗺️',
    titleEn: "The Map in Grandma's Attic",
    titleTr: 'Anneannenin Çatı Katındaki Harita',
    sentences: [
      'On a rainy afternoon, Elif was helping her grandmother sort old photo albums in the dusty attic when something slipped out of a green leather book.',
      'It was a yellowed hand-drawn map of Grandma’s garden from fifty years ago, marked with a small red X near the old fig tree!',
      'Grandma laughed and said she had buried a childhood "treasure box" there when she was ten years old, then completely forgotten about it.',
      'As soon as the rain stopped, Elif grabbed a little garden trowel and hurried outside with Grandma watching from the porch.',
      'After ten minutes of careful digging beside the fig tree roots, the trowel clinked against a rusty metal tin.',
      'Inside were glass marbles, a dried daisy, and a polite note Grandma had written to her future self.',
      'Elif smiled—it was much more special than gold coins!',
    ],
    glossary: [
      {
        word: 'attic',
        turkish: 'çatı katı',
        exampleTr: 'Elif anneannesine tozlu çatı katında yardım ediyordu.',
      },
      {
        word: 'buried',
        turkish: 'gömmüş / toprağa saklamış',
        exampleTr: 'Anneannesi on yaşındayken bahçeye bir hazine kutusu gömmüş.',
      },
      {
        word: 'trowel',
        turkish: 'küçük bahçe küreği / mala',
        exampleTr: 'Yağmur durunca Elif küçük bahçe küreğini kaptı.',
      },
      {
        word: 'clinked',
        turkish: 'çınladı / metal sesi çıkardı',
        exampleTr: 'Kürek paslı metal bir kutuya çarpıp çınladı.',
      },
      {
        word: 'marbles',
        turkish: 'cam misketler / bilyeler',
        exampleTr: 'Kutunun içinde renkli cam misketler vardı.',
      },
      {
        word: 'future',
        turkish: 'gelecek',
        exampleTr: 'Anneannesi gelecekteki kendisine nazik bir not yazmıştı.',
      },
    ],
    questions: [
      {
        id: 'read-a2-07-q1',
        type: 'main_idea',
        promptEn: 'What is this story mainly about?',
        promptTr: 'Bu hikaye temel olarak ne hakkındadır?',
        options: [
          'Elif finding an old map and uncovering Grandma’s childhood treasure box',
          'How to grow sweet figs in a rainy garden',
          'A girl painting a green leather book',
          'Buying shiny gold coins at an antique store',
        ],
        correctIndex: 0,
        explanationTr:
          'Hikaye, Elif’in eski bir harita bulup anneannesinin çocukluk hazine kutusunu topraktan çıkarmasını anlatır.',
      },
      {
        id: 'read-a2-07-q2',
        type: 'detail',
        promptEn: 'What three things were inside the rusty metal tin?',
        promptTr: 'Paslı metal kutunun içinde hangi üç şey vardı?',
        options: [
          'Gold coins, a map, and a silver key',
          'Glass marbles, a dried daisy, and a note to Grandma’s future self',
          'Old photos, crayons, and a tiny bell',
          'Seeds, ribbons, and a porcelain cup',
        ],
        correctIndex: 1,
        explanationTr:
          'Metinde cam misketler, kurutulmuş bir papatya ve gelecekteki kendisine yazdığı bir not bulunduğu yazıyor.',
      },
      {
        id: 'read-a2-07-q3',
        type: 'true_false',
        promptEn: 'True or False: Elif started digging in the garden during a heavy storm.',
        promptTr: 'Doğru mu Yanlış mı: Elif şiddetli bir fırtına sırasında bahçeyi kazmaya başladı.',
        options: ['True', 'False'],
        correctIndex: 1,
        explanationTr:
          'Yanlış! Elif yağmur durur durmaz ("As soon as the rain stopped") dışarı çıktı.',
      },
      {
        id: 'read-a2-07-q4',
        type: 'vocab_in_context',
        promptEn: 'What does "clinked" describe in the story?',
        promptTr: 'Hikayede "clinked" kelimesi neyi anlatır?',
        options: [
          'The light ringing sound of metal hitting metal',
          'The bright color of a summer flower',
          'The fast speed of falling rain',
          'The soft smell of old books',
        ],
        correctIndex: 0,
        explanationTr:
          'Bahçe küreğinin metal kutuya çarptığında çıkardığı hafif çınlama sesi "clinked" ile anlatılır.',
      },
      {
        id: 'read-a2-07-q5',
        type: 'sequence',
        promptEn: 'What happened FIRST in the story?',
        promptTr: 'Hikayede İLK olarak ne oldu?',
        options: [
          'Elif dug beside the fig tree roots.',
          'A yellowed map slipped out of a green leather book in the attic.',
          'Grandma read her childhood note aloud.',
          'The trowel hit a rusty metal tin.',
        ],
        correctIndex: 1,
        explanationTr:
          'Önce çatı katında eski fotoğraf albümlerini düzenlerken yeşil deri kitaptan sararmış harita düştü.',
      },
    ],
    reflectionPromptEn: 'If you buried a time-capsule box today for your future self, what three treasures would you put inside?',
    reflectionPromptTr: 'Bugün gelecekteki kendin için bir zaman kapsülü gömsen, içine hangi üç hazineyi koyardın?',
  },

  // ── 5. Creativity & Sports (A2) ────────────────────────────────────────────
  {
    id: 'read-a2-08',
    slug: 'making-a-stop-motion-film',
    level: 'A2',
    theme: 'creativity_sports',
    emoji: '🎬',
    titleEn: 'Making a Stop-Motion Film',
    titleTr: 'Stop-Motion Film Çekmek',
    sentences: [
      'Have you ever wondered how clay characters seem to walk and dance all by themselves in movies?',
      'Last weekend, Lara decided to make her very own one-minute stop-motion film on her desk.',
      'First, she sculpted a tiny purple dinosaur and a friendly yellow snail out of modeling clay.',
      'Next, she painted a cardboard shoebox to look like a sunny jungle stage and placed her tablet on a steady stack of books so the camera would not wiggle.',
      'Then came the secret trick of stop-motion: Lara snapped a photo, moved the dinosaur’s foot just one millimeter, and snapped another photo.',
      'She repeated those tiny steps more than one hundred times with great patience.',
      'When she pressed play on the animation app, the dinosaur waved hello and raced the snail across the jungle!',
      'Her whole family clapped at the living-room movie premiere.',
    ],
    glossary: [
      {
        word: 'sculpted',
        turkish: 'şekillendirdi / heykelini yaptı',
        exampleTr: 'Oyun hamurundan minik mor bir dinozor şekillendirdi.',
      },
      {
        word: 'stage',
        turkish: 'sahne',
        exampleTr: 'Ayakkabı kutusunu güneşli bir orman sahnesi gibi boyadı.',
      },
      {
        word: 'wiggle',
        turkish: 'sallanmak / oynamak',
        exampleTr: 'Kameranın sallanmaması için tableti kitapların üstüne koydu.',
      },
      {
        word: 'snapped',
        turkish: 'çekti (fotoğraf)',
        exampleTr: 'Bir fotoğraf çekti ve dinozorun ayağını bir milimetre oynattı.',
      },
      {
        word: 'patience',
        turkish: 'sabır',
        exampleTr: 'Bu küçük adımları büyük bir sabırla yüz kez tekrarladı.',
      },
      {
        word: 'premiere',
        turkish: 'ilk gösterim / gala',
        exampleTr: 'Tüm ailesi oturma odasındaki ilk gösterimde alkışladı.',
      },
    ],
    questions: [
      {
        id: 'read-a2-08-q1',
        type: 'main_idea',
        promptEn: 'What is this passage mainly about?',
        promptTr: 'Bu parça temel olarak ne hakkındadır?',
        options: [
          'How Lara created her own stop-motion clay movie at home',
          'Why dinosaurs lived in sunny jungles',
          'How to buy the best camera in a store',
          'A race between real snails in a garden',
        ],
        correctIndex: 0,
        explanationTr:
          'Parça, Lara’nın oyun hamuru karakterleriyle kendi stop-motion kısa filmini nasıl yaptığını anlatır.',
      },
      {
        id: 'read-a2-08-q2',
        type: 'detail',
        promptEn: 'Why did Lara place her tablet on a steady stack of books?',
        promptTr: 'Lara tabletini neden sağlam bir kitap yığınının üstüne koydu?',
        options: [
          'To hide the books from her brother',
          'So the camera would not wiggle while taking photos',
          'To make the shoebox heavier',
          'Because her desk was wet with paint',
        ],
        correctIndex: 1,
        explanationTr:
          'Fotoğraf çekerken kameranın sallanmaması için ("so the camera would not wiggle") tableti sabit tuttu.',
      },
      {
        id: 'read-a2-08-q3',
        type: 'true_false',
        promptEn: 'True or False: Lara only needed to take five photos for her whole stop-motion film.',
        promptTr: 'Doğru mu Yanlış mı: Lara’nın tüm filmi için sadece beş fotoğraf çekmesi yetti.',
        options: ['True', 'False'],
        correctIndex: 1,
        explanationTr:
          'Yanlış! Lara bu küçük adımları yüzden fazla kez ("more than one hundred times") tekrarladı.',
      },
      {
        id: 'read-a2-08-q4',
        type: 'vocab_in_context',
        promptEn: 'What does "sculpted" mean in the third sentence?',
        promptTr: 'Üçüncü cümledeki "sculpted" kelimesi ne anlama gelir?',
        options: [
          'Shaped by hand out of clay',
          'Watched on a television screen',
          'Colored with thin watercolors',
          'Cut out of a magazine',
        ],
        correctIndex: 0,
        explanationTr:
          '"Sculpted" kil veya oyun hamuru gibi malzemeleri elle şekillendirmek demektir.',
      },
      {
        id: 'read-a2-08-q5',
        type: 'sequence',
        promptEn: 'What did Lara do right AFTER sculpting her clay dinosaur and snail?',
        promptTr: 'Lara hamurdan dinozor ve salyangozu yaptıktan hemen SONRA ne yaptı?',
        options: [
          'She invited her family to the premiere.',
          'She painted a cardboard shoebox into a jungle stage.',
          'She pressed play on the animation app.',
          'She moved the dinosaur’s foot one millimeter.',
        ],
        correctIndex: 1,
        explanationTr:
          'Karakterleri şekillendirdikten sonra ("Next") ayakkabı kutusunu güneşli bir orman sahnesine boyadı.',
      },
    ],
    reflectionPromptEn: 'If you made a one-minute stop-motion movie, who would your two main characters be?',
    reflectionPromptTr: 'Bir dakikalık bir stop-motion film çeksen, iki ana karakterin kim olurdu?',
  },

  {
    id: 'read-a2-09',
    slug: 'how-cartoons-come-alive',
    level: 'A2',
    theme: 'creativity_sports',
    emoji: '🎨',
    titleEn: 'How Cartoons Come Alive',
    titleTr: 'Çizgi Filmler Nasıl Canlanır?',
    sentences: [
      'When you watch your favorite animated cartoon, the characters jump, laugh, and run so smoothly that they look completely real.',
      'Yet every cartoon actually starts as thousands of still drawings shown very quickly one after another!',
      'Our eyes and brain blend those fast pictures together—usually twenty-four frames every single second—so our mind sees continuous motion.',
      'Long ago, animators drew every frame by hand on clear plastic sheets and painted each character with tiny brushes.',
      'Today, many artists use digital drawing pens and powerful computers, although they still sketch storyboards first to plan every scene and funny expression.',
      'Next come the voice actors, who bring personalities to life inside quiet recording booths, followed by sound designers who add footsteps, splashes, and cheerful music.',
      'You can even test this magic at home by drawing a bouncing ball on the corners of a small flipbook!',
    ],
    glossary: [
      {
        word: 'still',
        turkish: 'hareketsiz / durağan',
        exampleTr: 'Her çizgi film aslında binlerce hareketsiz çizimden oluşur.',
      },
      {
        word: 'blend',
        turkish: 'birleştirmek / kaynaştırmak',
        exampleTr: 'Gözlerimiz ve beynimiz hızlı resimleri birleştirerek hareket gibi görür.',
      },
      {
        word: 'frames',
        turkish: 'kareler (film kareleri)',
        exampleTr: 'Genellikle her saniyede yirmi dört kare gösterilir.',
      },
      {
        word: 'storyboards',
        turkish: 'taslak sahne çizimleri',
        exampleTr: 'Sanatçılar her sahneyi planlamak için önce taslak çizimler yapar.',
      },
      {
        word: 'voice actors',
        turkish: 'seslendirme sanatçıları',
        exampleTr: 'Seslendirme sanatçıları karakterlere kişilik kazandırır.',
      },
      {
        word: 'flipbook',
        turkish: 'çevirmeli çizim defteri',
        exampleTr: 'Küçük bir çevirmeli defterin köşesine zıplayan top çizerek bunu deneyebilirsin.',
      },
    ],
    questions: [
      {
        id: 'read-a2-09-q1',
        type: 'main_idea',
        promptEn: 'What is the main idea of this passage?',
        promptTr: 'Bu parçanın ana fikri nedir?',
        options: [
          'How drawings, voices, and sound work together to bring cartoons to life',
          'Why plastic sheets are better than computers',
          'How to record cheerful songs on a piano',
          'Why bouncing balls are hard to draw',
        ],
        correctIndex: 0,
        explanationTr:
          'Parça, hızlı çizim kareleri, seslendirme ve müziklerin birleşerek çizgi filmleri nasıl canlandırdığını anlatır.',
      },
      {
        id: 'read-a2-09-q2',
        type: 'detail',
        promptEn: 'About how many frames per second are usually shown in a cartoon?',
        promptTr: 'Bir çizgi filmde genellikle saniyede kaç kare gösterilir?',
        options: ['Four', 'Twelve', 'Twenty-four', 'One hundred'],
        correctIndex: 2,
        explanationTr:
          'Metinde genellikle her saniyede yirmi dört kare ("twenty-four frames every single second") gösterildiği yazıyor.',
      },
      {
        id: 'read-a2-09-q3',
        type: 'true_false',
        promptEn: 'True or False: Modern cartoon artists never sketch storyboards anymore.',
        promptTr: 'Doğru mu Yanlış mı: Günümüz çizgi film sanatçıları artık hiç taslak çizim (storyboard) yapmaz.',
        options: ['True', 'False'],
        correctIndex: 1,
        explanationTr:
          'Yanlış! Dijital araçlar kullansalar da her sahneyi planlamak için hâlâ önce taslak sahne çizimleri yaparlar.',
      },
      {
        id: 'read-a2-09-q4',
        type: 'vocab_in_context',
        promptEn: 'In the passage, what does "blend" mean?',
        promptTr: 'Parçada "blend" kelimesi ne anlama gelir?',
        options: [
          'To erase a picture completely',
          'To combine smoothly so things feel like one',
          'To cut paper into tiny pieces',
          'To play music loudly',
        ],
        correctIndex: 1,
        explanationTr:
          '"Blend" ayrı görüntüleri pürüzsüzce birleştirip tek bir akıcı hareket gibi algılamak demektir.',
      },
      {
        id: 'read-a2-09-q5',
        type: 'sequence',
        promptEn: 'According to the passage, who adds footsteps, splashes, and music AFTER the voice actors?',
        promptTr: 'Parçaya göre seslendirme sanatçılarından SONRA ayak sesleri ve müziği kim ekler?',
        options: [
          'Sound designers',
          'Flipbook readers',
          'Plastic painters',
          'Movie ticket sellers',
        ],
        correctIndex: 0,
        explanationTr:
          'Seslendirme sanatçılarının ardından ses tasarımcıları ("sound designers") efektleri ve müziği ekler.',
      },
    ],
    reflectionPromptEn: 'If you created your own cartoon character, what would it look like and what funny catchphrase would it say?',
    reflectionPromptTr: 'Kendi çizgi film karakterini yaratsan neye benzerdi ve en meşhur komik sözü ne olurdu?',
  },

  // ── 6. Friendship & Everyday Life (A2) ─────────────────────────────────────
  {
    id: 'read-a2-10',
    slug: 'pen-pals-across-the-sea',
    level: 'A2',
    theme: 'friendship_life',
    emoji: '✉️',
    titleEn: 'Pen Pals Across the Sea',
    titleTr: 'Deniz Aşırı Mektup Arkadaşları',
    sentences: [
      'Every month, Deniz checks the mailbox with excitement because she has a pen pal named Hannah who lives by the rocky coast of Ireland.',
      'Their English teachers connected their two classes last autumn so students could practice writing real letters.',
      'Even though they live thousands of kilometers apart, Deniz and Hannah quickly noticed how much they have in common.',
      'In her newest letter, Hannah sent a colorful postcard of green Irish hills and described her woolly sheepdog, Clover.',
      'She also asked Deniz what life is like in Izmir and how to say "best friend" in Turkish.',
      'Deniz sat by her desk and wrote back carefully, adding cat stickers, a drawing of a sunny Aegean ferry, and a mini Turkish phrase guide.',
      'When she sealed the envelope, Deniz smiled because friendship easily crosses oceans when two kids share their worlds.',
    ],
    glossary: [
      {
        word: 'pen pal',
        turkish: 'mektup arkadaşı',
        exampleTr: 'Deniz’in İrlanda’da yaşayan Hannah adında bir mektup arkadaşı vardır.',
      },
      {
        word: 'coast',
        turkish: 'kıyı / sahil',
        exampleTr: 'Hannah İrlanda’nın kayalık kıyısında yaşar.',
      },
      {
        word: 'in common',
        turkish: 'ortak yönleri olmak',
        exampleTr: 'Ne kadar çok ortak yönleri olduğunu hemen fark ettiler.',
      },
      {
        word: 'postcard',
        turkish: 'kartpostal',
        exampleTr: 'Hannah yeşil İrlanda tepelerinin renkli bir kartpostalını gönderdi.',
      },
      {
        word: 'phrase guide',
        turkish: 'ifade / kelime rehberi',
        exampleTr: 'Deniz mektubuna küçük bir Türkçe ifade rehberi ekledi.',
      },
      {
        word: 'sealed',
        turkish: 'kapattı / yapıştırdı (zarfı)',
        exampleTr: 'Zarfı kapatırken gülümsedi.',
      },
    ],
    questions: [
      {
        id: 'read-a2-10-q1',
        type: 'main_idea',
        promptEn: 'What is this story mainly about?',
        promptTr: 'Bu hikaye temel olarak ne hakkındadır?',
        options: [
          'Two girls in Turkey and Ireland building a warm friendship through letters',
          'A sheepdog learning how to ride a ferry',
          'How to collect old stamps in a museum',
          'A summer holiday on a snowy mountain',
        ],
        correctIndex: 0,
        explanationTr:
          'Hikaye, İzmir’deki Deniz ile İrlanda’daki Hannah’nın mektuplaşarak kurduğu sıcak dostluğu anlatır.',
      },
      {
        id: 'read-a2-10-q2',
        type: 'detail',
        promptEn: 'What Turkish phrase did Hannah ask Deniz how to say?',
        promptTr: 'Hannah, Deniz’e Türkçede hangi ifadeyi nasıl söyleyeceğini sordu?',
        options: [
          'Good morning',
          'Best friend',
          'Happy birthday',
          'Thank you',
        ],
        correctIndex: 1,
        explanationTr:
          'Metinde "how to say \'best friend\' in Turkish" (Türkçede en iyi arkadaş nasıl denir) ifadesi geçer.',
      },
      {
        id: 'read-a2-10-q3',
        type: 'true_false',
        promptEn: 'True or False: Deniz and Hannah met because their English teachers connected their classes.',
        promptTr: 'Doğru mu Yanlış mı: Deniz ve Hannah, İngilizce öğretmenleri sınıflarını eşleştirdiği için tanıştı.',
        options: ['True', 'False'],
        correctIndex: 0,
        explanationTr:
          'Doğru! "Their English teachers connected their two classes last autumn so students could practice writing real letters."',
      },
      {
        id: 'read-a2-10-q4',
        type: 'vocab_in_context',
        promptEn: 'What does "have in common" mean in the story?',
        promptTr: 'Hikayede "have in common" ne anlama gelir?',
        options: [
          'To live in the exact same house',
          'To share similar likes, habits, or interests',
          'To disagree about everything',
          'To speak only one language',
        ],
        correctIndex: 1,
        explanationTr:
          '"Have in common" ortak zevklere, ilgilere veya özelliklere sahip olmak demektir.',
      },
      {
        id: 'read-a2-10-q5',
        type: 'sequence',
        promptEn: 'What did Deniz do right BEFORE sealing the envelope?',
        promptTr: 'Deniz zarfı kapatmadan hemen ÖNCE ne yaptı?',
        options: [
          'She wrote back with cat stickers, a ferry drawing, and a mini Turkish phrase guide.',
          'She went to Ireland by airplane.',
          'She met Clover the sheepdog at the park.',
          'She painted green hills on her wall.',
        ],
        correctIndex: 0,
        explanationTr:
          'Deniz önce cevabını yazıp kedi çıkartmaları, vapur çizimi ve Türkçe ifade rehberini ekledi, sonra zarfı kapattı.',
      },
    ],
    reflectionPromptEn: 'If you had a pen pal in another country, what is one cool thing about Turkey you would tell them?',
    reflectionPromptTr: 'Başka bir ülkede mektup arkadaşın olsaydı, ona Türkiye hakkında anlatacağın harika bir şey ne olurdu?',
  },

  {
    id: 'read-a2-11',
    slug: 'rainy-saturday-board-game-cup',
    level: 'A2',
    theme: 'friendship_life',
    emoji: '🎲',
    titleEn: 'Rainy Saturday Board Game Cup',
    titleTr: 'Yağmurlu Cumartesi Kutu Oyunu Kupası',
    sentences: [
      'When heavy rain tapped against the living-room windows all Saturday morning, Ece’s family had to cancel their bicycle ride.',
      'At first, Ece sighed because she had been looking forward to riding in the park all week.',
      'Then her older cousin Mert had a brilliant idea: "Let’s host the First Annual Rainy-Day Board Game Cup!"',
      'Within ten minutes, everyone arranged cozy cushions around the low table and made a homemade trophy from shiny aluminum foil.',
      'They played three exciting rounds: a fast word-spelling game, a clever mystery card match, and a giant map puzzle.',
      'In the final round, Ece spotted the last missing island piece just two seconds before the timer buzzed!',
      'Although Ece won the shiny foil cup, everyone laughed so much over hot cocoa and popcorn that nobody missed the sunshine at all.',
    ],
    glossary: [
      {
        word: 'cancel',
        turkish: 'iptal etmek',
        exampleTr: 'Yağmur yüzünden bisiklet gezisini iptal etmek zorunda kaldılar.',
      },
      {
        word: 'sighed',
        turkish: 'iç çekti',
        exampleTr: 'Ece başta biraz üzülüp iç çekti.',
      },
      {
        word: 'brilliant',
        turkish: 'harika / parlak',
        exampleTr: 'Kuzeni Mert’in aklına harika bir fikir geldi.',
      },
      {
        word: 'cushions',
        turkish: 'minderler / yastıklar',
        exampleTr: 'Alçak masanın etrafına rahat minderler dizdiler.',
      },
      {
        word: 'trophy',
        turkish: 'kupa / ödül',
        exampleTr: 'Parlak alüminyum folyodan ev yapımı bir kupa yaptılar.',
      },
      {
        word: 'buzzed',
        turkish: 'çaldı / öttü (zamanlayıcı)',
        exampleTr: 'Zamanlayıcı ötmeden iki saniye önce son parçayı buldu.',
      },
    ],
    questions: [
      {
        id: 'read-a2-11-q1',
        type: 'main_idea',
        promptEn: 'What is the main message of this story?',
        promptTr: 'Bu hikayenin ana mesajı nedir?',
        options: [
          'A rainy day can still turn into a wonderful family adventure indoors.',
          'Bicycles should never be ridden in parks.',
          'Aluminum foil is expensive to buy.',
          'Word games are harder than map puzzles.',
        ],
        correctIndex: 0,
        explanationTr:
          'Hikaye, yağmur yüzünden iptal edilen planın yaratıcı bir fikirle harika bir ev içi aile eğlencesine dönüşebileceğini gösterir.',
      },
      {
        id: 'read-a2-11-q2',
        type: 'detail',
        promptEn: 'What did the family use to make their homemade trophy?',
        promptTr: 'Aile ev yapımı kupayı yapmak için ne kullandı?',
        options: [
          'Cardboard boxes',
          'Shiny aluminum foil',
          'Plastic cups',
          'Yellow paper',
        ],
        correctIndex: 1,
        explanationTr:
          'Metinde "made a homemade trophy from shiny aluminum foil" (parlak alüminyum folyodan kupa yaptılar) denir.',
      },
      {
        id: 'read-a2-11-q3',
        type: 'true_false',
        promptEn: 'True or False: Ece’s family played five different board games in the cup.',
        promptTr: 'Doğru mu Yanlış mı: Ece’nin ailesi kupada beş farklı kutu oyunu oynadı.',
        options: ['True', 'False'],
        correctIndex: 1,
        explanationTr:
          'Yanlış! Üç heyecanlı tur ("three exciting rounds") oynadılar: kelime oyunu, kart eşleştirme ve harita yapbozu.',
      },
      {
        id: 'read-a2-11-q4',
        type: 'vocab_in_context',
        promptEn: 'What does "cancel" mean in the first sentence?',
        promptTr: 'İlk cümledeki "cancel" kelimesi ne anlama gelir?',
        options: [
          'To decide not to do a planned activity',
          'To start an event one hour early',
          'To invite more neighbors to join',
          'To wash a bicycle with soap',
        ],
        correctIndex: 0,
        explanationTr:
          '"Cancel" planlanan bir etkinliği yapmamaya karar vermek, yani iptal etmek demektir.',
      },
      {
        id: 'read-a2-11-q5',
        type: 'sequence',
        promptEn: 'Which game happened in the FINAL round of the Board Game Cup?',
        promptTr: 'Kutu Oyunu Kupası’nın SON turunda hangi oyun oynandı?',
        options: [
          'A bicycle race in the park',
          'A fast word-spelling game',
          'A mystery card match',
          'A giant map puzzle',
        ],
        correctIndex: 3,
        explanationTr:
          'Son turda ("In the final round") dev harita yapbozunda kayıp ada parçasını bularak kupayı kazandı.',
      },
    ],
    reflectionPromptEn: 'What is your favorite game to play at home with your family on a rainy weekend?',
    reflectionPromptTr: 'Yağmurlu bir hafta sonunda ailenle evde oynamayı en sevdiğin oyun hangisidir?',
  },

  {
    id: 'read-a2-12',
    slug: 'helping-at-the-animal-shelter',
    level: 'A2',
    theme: 'friendship_life',
    emoji: '🐾',
    titleEn: 'Helping at the Animal Shelter',
    titleTr: 'Hayvan Barınağında Yardım Etmek',
    sentences: [
      'Every second Sunday, Nil and her aunt volunteer for two hours at a cheerful community animal shelter on the edge of town.',
      'Before greeting any pets, the shelter vet reminds young helpers to speak softly and wash their hands carefully so every animal feels calm and safe.',
      'Nil’s favorite job is refilling fresh water bowls and brushing the fluffy coats of older dogs who love gentle attention.',
      'Last Sunday, she noticed a shy golden puppy sitting quietly in the corner of his kennel.',
      'Instead of rushing toward him, Nil sat patiently beside the gate and read a storybook aloud in a soft, rhythmic voice.',
      'After five minutes, the puppy wagged his tail, trotted over, and rested his chin near Nil’s shoe!',
      'Driving home, Nil felt proud because small acts of kindness can help lonely animals trust people again.',
    ],
    glossary: [
      {
        word: 'volunteer',
        turkish: 'gönüllü olarak yardım etmek',
        exampleTr: 'Nil ve teyzesi iki haftada bir barınakta gönüllü çalışır.',
      },
      {
        word: 'shelter',
        turkish: 'barınak',
        exampleTr: 'Kasabanın kenarındaki neşeli hayvan barınağına giderler.',
      },
      {
        word: 'vet',
        turkish: 'veteriner',
        exampleTr: 'Barınak veterineri genç yardımcılara nazik olmayı hatırlatır.',
      },
      {
        word: 'kennel',
        turkish: 'köpek kulübesi / bölmesi',
        exampleTr: 'Utangaç yavru köpek bölmesinin köşesinde sessizce oturuyordu.',
      },
      {
        word: 'wagged',
        turkish: 'salladı (kuyruk)',
        exampleTr: 'Beş dakika sonra yavru köpek kuyruğunu salladı.',
      },
      {
        word: 'trust',
        turkish: 'güvenmek',
        exampleTr: 'Küçük iyilikler hayvanların insanlara yeniden güvenmesine yardım eder.',
      },
    ],
    questions: [
      {
        id: 'read-a2-12-q1',
        type: 'main_idea',
        promptEn: 'What is the main idea of this story?',
        promptTr: 'Bu hikayenin ana fikri nedir?',
        options: [
          'Gentle patience and kindness help shelter animals feel safe and loved.',
          'All puppies love loud music and fast running.',
          'Animal shelters are only open on Mondays.',
          'Storybooks are only for classroom reading.',
        ],
        correctIndex: 0,
        explanationTr:
          'Hikaye, sabır ve şefkatle gösterilen küçük iyiliklerin barınaktaki hayvanların güvenini nasıl kazandığını anlatır.',
      },
      {
        id: 'read-a2-12-q2',
        type: 'detail',
        promptEn: 'How did Nil help the shy golden puppy feel comfortable?',
        promptTr: 'Nil utangaç altın renkli yavru köpeğin rahatlamasına nasıl yardım etti?',
        options: [
          'She clapped loudly and chased him around.',
          'She sat patiently beside the gate and read a storybook softly.',
          'She gave him a big piece of chocolate cake.',
          'She carried him straight to the car.',
        ],
        correctIndex: 1,
        explanationTr:
          'Nil kapının yanında sabırla oturup yumuşak bir sesle hikaye kitabı okudu.',
      },
      {
        id: 'read-a2-12-q3',
        type: 'true_false',
        promptEn: 'True or False: The shelter vet tells helpers to wash their hands before greeting pets.',
        promptTr: 'Doğru mu Yanlış mı: Barınak veterineri yardımcılara hayvanlarla ilgilenmeden önce ellerini yıkamalarını söyler.',
        options: ['True', 'False'],
        correctIndex: 0,
        explanationTr:
          'Doğru! Veteriner, yumuşak konuşmalarını ve ellerini dikkatle yıkamalarını hatırlatır.',
      },
      {
        id: 'read-a2-12-q4',
        type: 'vocab_in_context',
        promptEn: 'What does "volunteer" mean in the first sentence?',
        promptTr: 'İlk cümledeki "volunteer" kelimesi ne anlama gelir?',
        options: [
          'To choose to help freely without being paid',
          'To buy pet food at a supermarket',
          'To adopt ten puppies at once',
          'To take photographs of birds',
        ],
        correctIndex: 0,
        explanationTr:
          '"Volunteer" karşılık beklemeden gönüllü olarak yardım etmek demektir.',
      },
      {
        id: 'read-a2-12-q5',
        type: 'sequence',
        promptEn: 'What did the shy puppy do AFTER listening to Nil read for five minutes?',
        promptTr: 'Utangaç yavru köpek Nil’i beş dakika dinledikten SONRA ne yaptı?',
        options: [
          'He hid further back in the corner.',
          'He fell fast asleep immediately.',
          'He wagged his tail, trotted over, and rested his chin near Nil’s shoe.',
          'He barked loudly at the shelter vet.',
        ],
        correctIndex: 2,
        explanationTr:
          'Beş dakika sonra kuyruğunu sallayıp yanına geldi ve çenesini Nil’in ayakkabısının yanına yasladı.',
      },
    ],
    reflectionPromptEn: 'What is one kind thing you can do to help animals in your neighborhood or community?',
    reflectionPromptTr: 'Mahallendeki veya çevrendeki hayvanlara yardım etmek için yapabileceğin güzel bir iyilik nedir?',
  },
];
