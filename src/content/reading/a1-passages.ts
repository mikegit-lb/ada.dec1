import type { ReadingPassage } from '../types';

export const A1_PASSAGES: readonly ReadingPassage[] = [
  // ── 1. Animals & Nature (A1) ───────────────────────────────────────────────
  {
    id: 'read-a1-01',
    slug: 'mochi-the-rescue-kitten',
    level: 'A1',
    theme: 'animals_nature',
    emoji: '🐱',
    titleEn: 'Mochi the Rescue Kitten',
    titleTr: 'Kurtarılan Yavru Kedi Mochi',
    sentences: [
      'Mochi is a small white kitten with soft orange ears.',
      'Last week, Ela finds him inside a cardboard box near the park.',
      'He is cold, hungry, and a little scared.',
      'Ela wraps the tiny kitten in her warm scarf and carries him home.',
      'Her mother gives Mochi a bowl of fresh water and special kitten food.',
      'After dinner, Mochi curls up on a soft blue blanket and falls asleep.',
      'The next morning, he is happy and playful.',
      'He chases a bright red yarn ball across the living room floor.',
      'Now Mochi has a safe, loving home with Ela.',
    ],
    glossary: [
      {
        word: 'kitten',
        turkish: 'yavru kedi',
        exampleTr: 'Mochi küçük ve tatlı bir yavru kedidir.',
      },
      {
        word: 'cardboard',
        turkish: 'karton',
        exampleTr: 'Ela onu parkın yanında bir karton kutunun içinde bulur.',
      },
      {
        word: 'wraps',
        turkish: 'sarar',
        exampleTr: 'Ela kediyi sıcak atkısına sarar.',
      },
      {
        word: 'blanket',
        turkish: 'battaniye',
        exampleTr: 'Mochi yumuşak mavi bir battaniyenin üstünde uyur.',
      },
      {
        word: 'playful',
        turkish: 'oyuncu',
        exampleTr: 'Ertesi sabah çok mutlu ve oyuncudur.',
      },
      {
        word: 'chases',
        turkish: 'kovalar',
        exampleTr: 'Kırmızı yün topunu oturma odasında kovalar.',
      },
    ],
    questions: [
      {
        id: 'read-a1-01-q1',
        type: 'main_idea',
        promptEn: 'What is this story mostly about?',
        promptTr: 'Bu hikaye en çok ne hakkındadır?',
        options: [
          'A kitten finding a new, loving home',
          'A girl buying a new blue scarf',
          'A cat getting lost at school',
          'A park with many big dogs',
        ],
        correctIndex: 0,
        explanationTr:
          'Hikaye, Ela’nın parkta bulduğu yavru kedi Mochi’yi eve alıp ona sevgi dolu bir yuva vermesini anlatır.',
      },
      {
        id: 'read-a1-01-q2',
        type: 'detail',
        promptEn: 'What does Ela use to keep Mochi warm on the way home?',
        promptTr: 'Ela, Mochi’yi eve götürürken sıcak tutmak için ne kullanır?',
        options: [
          'A blue blanket',
          'Her warm scarf',
          'A big coat',
          'A cardboard box',
        ],
        correctIndex: 1,
        explanationTr:
          'Metinde "Ela wraps the tiny kitten in her warm scarf" (Ela minik kediyi sıcak atkısına sarar) denir.',
      },
      {
        id: 'read-a1-01-q3',
        type: 'true_false',
        promptEn: 'True or False: Mochi is still scared the next morning.',
        promptTr: 'Doğru mu Yanlış mı: Mochi ertesi sabah hâlâ korkmuştur.',
        options: ['True', 'False'],
        correctIndex: 1,
        explanationTr:
          'Yanlış! Ertesi sabah Mochi mutlu ve oyuncudur ("The next morning, he is happy and playful").',
      },
      {
        id: 'read-a1-01-q4',
        type: 'vocab_in_context',
        promptEn: 'In the story, what does the word "playful" mean?',
        promptTr: 'Hikayede "playful" kelimesi ne anlama gelir?',
        options: [
          'Very sleepy',
          'Angry and loud',
          'Full of fun and ready to play',
          'Hungry for dinner',
        ],
        correctIndex: 2,
        explanationTr:
          '"Playful" oyuncu demektir; Mochi kırmızı yün topunu kovalayarak oyun oynar.',
      },
      {
        id: 'read-a1-01-q5',
        type: 'sequence',
        promptEn: 'What does Mochi do right after eating dinner?',
        promptTr: 'Mochi akşam yemeğini yedikten hemen sonra ne yapar?',
        options: [
          'He chases a red yarn ball.',
          'He hides in a cardboard box.',
          'He sleeps on a soft blue blanket.',
          'He goes back to the park.',
        ],
        correctIndex: 2,
        explanationTr:
          'Yemekten sonra ("After dinner") Mochi mavi battaniyenin üstüne kıvrılıp uyur.',
      },
    ],
    reflectionPromptEn: 'If you rescued a tiny kitten, what name would you give it and why?',
    reflectionPromptTr: 'Minik bir yavru kedi kurtarsaydın ona hangi ismi verirdin ve neden?',
  },

  {
    id: 'read-a1-02',
    slug: 'the-clever-octopus',
    level: 'A1',
    theme: 'animals_nature',
    emoji: '🐙',
    titleEn: 'The Clever Octopus',
    titleTr: 'Zeki Ahtapot',
    sentences: [
      'The octopus is one of the smartest animals in the blue ocean.',
      'It has a soft body, two big eyes, and eight strong arms.',
      'An octopus has no bones, so it can squeeze through very tiny holes in rocks.',
      'It is also a master of disguise!',
      'In just one second, an octopus can change its skin color to match brown sand or green sea plants.',
      'This clever trick helps it hide from hungry sharks.',
      'In aquariums, octopuses can even open glass jars with their arms to reach tasty treats.',
      'What an amazing sea creature!',
    ],
    glossary: [
      {
        word: 'octopus',
        turkish: 'ahtapot',
        exampleTr: 'Ahtapot okyanustaki en zeki hayvanlardan biridir.',
      },
      {
        word: 'bones',
        turkish: 'kemikler',
        exampleTr: 'Ahtapotun hiç kemiği yoktur.',
      },
      {
        word: 'squeeze',
        turkish: 'sıkışıp geçmek',
        exampleTr: 'Kayalardaki çok küçük deliklerden sıkışıp geçebilir.',
      },
      {
        word: 'disguise',
        turkish: 'kılık değiştirme / kamuflaj',
        exampleTr: 'Ahtapot adeta bir kamuflaj ustasıdır.',
      },
      {
        word: 'sharks',
        turkish: 'köpekbalıkları',
        exampleTr: 'Renk değiştirme numarası aç köpekbalıklarından saklanmasına yardım eder.',
      },
      {
        word: 'jars',
        turkish: 'kavanozlar',
        exampleTr: 'Akvaryumlarda kollarıyla cam kavanozları bile açabilirler.',
      },
    ],
    questions: [
      {
        id: 'read-a1-02-q1',
        type: 'main_idea',
        promptEn: 'What is the main idea of this passage?',
        promptTr: 'Bu parçanın ana fikri nedir?',
        options: [
          'Sharks are the biggest fish in the sea.',
          'Octopuses are very smart animals with amazing skills.',
          'Aquariums have many glass jars.',
          'Sea plants are always bright green.',
        ],
        correctIndex: 1,
        explanationTr:
          'Parça, ahtapotların çok zeki olduğunu ve harika yeteneklere sahip olduğunu anlatır.',
      },
      {
        id: 'read-a1-02-q2',
        type: 'detail',
        promptEn: 'Why can an octopus fit through very tiny holes?',
        promptTr: 'Bir ahtapot neden çok küçük deliklerden geçebilir?',
        options: [
          'Because it has no bones',
          'Because it has green skin',
          'Because it swims very slowly',
          'Because it lives in a jar',
        ],
        correctIndex: 0,
        explanationTr:
          'Metinde "An octopus has no bones, so it can squeeze through very tiny holes" denir.',
      },
      {
        id: 'read-a1-02-q3',
        type: 'true_false',
        promptEn: 'True or False: It takes an octopus ten minutes to change its color.',
        promptTr: 'Doğru mu Yanlış mı: Bir ahtapotun renk değiştirmesi on dakika sürer.',
        options: ['True', 'False'],
        correctIndex: 1,
        explanationTr:
          'Yanlış! Ahtapot rengini sadece bir saniyede ("In just one second") değiştirebilir.',
      },
      {
        id: 'read-a1-02-q4',
        type: 'vocab_in_context',
        promptEn: 'What does "a master of disguise" mean in the text?',
        promptTr: 'Metinde "a master of disguise" ne anlama gelir?',
        options: [
          'An animal that swims the fastest',
          'An animal that eats only plants',
          'An animal that is great at hiding and changing how it looks',
          'An animal that sleeps all day',
        ],
        correctIndex: 2,
        explanationTr:
          'Ahtapot, kum ve deniz bitkilerine benzemek için rengini değiştirir; yani gizlenme ustasıdır.',
      },
      {
        id: 'read-a1-02-q5',
        type: 'sequence',
        promptEn: 'Which amazing fact does the passage mention LAST?',
        promptTr: 'Parçada EN SON hangi harika bilgiden bahsedilir?',
        options: [
          'An octopus has eight strong arms.',
          'An octopus has no bones.',
          'An octopus changes color to hide from sharks.',
          'An octopus can open glass jars to reach treats.',
        ],
        correctIndex: 3,
        explanationTr:
          'Parçanın sonunda akvaryumlardaki ahtapotların ödüllere ulaşmak için cam kavanoz açabildiğinden bahsedilir.',
      },
    ],
    reflectionPromptEn: 'Which superpower of the octopus would you like to have: squeezing through tiny spaces or changing colors?',
    reflectionPromptTr: 'Ahtapotun hangi süper gücüne sahip olmak isterdin: küçücük yerlerden geçmek mi, renk değiştirmek mi?',
  },

  // ── 2. Science & Space (A1) ────────────────────────────────────────────────
  {
    id: 'read-a1-03',
    slug: 'breakfast-on-the-space-station',
    level: 'A1',
    theme: 'science_space',
    emoji: '🚀',
    titleEn: 'Breakfast on the Space Station',
    titleTr: 'Uzay İstasyonunda Kahvaltı',
    sentences: [
      'Good morning from outer space!',
      'On the International Space Station, breakfast looks very funny.',
      'There is almost no gravity, so food and spoons float in the air.',
      'Astronauts do not eat normal bread because tiny crumbs can fly into the computers.',
      'Instead, they use soft tortillas with peanut butter or warm eggs.',
      'Drinks like orange juice come inside special silver pouches with a straw.',
      'Astronauts also stick their food packs to the table with Velcro.',
      'Eating in space takes practice, but the view of blue Earth is unforgettable!',
    ],
    glossary: [
      {
        word: 'gravity',
        turkish: 'yerçekimi',
        exampleTr: 'Uzay istasyonunda neredeyse hiç yerçekimi yoktur.',
      },
      {
        word: 'float',
        turkish: 'havada süzülmek',
        exampleTr: 'Yiyecekler ve kaşıklar havada süzülür.',
      },
      {
        word: 'crumbs',
        turkish: 'kırıntılar',
        exampleTr: 'Küçük ekmek kırıntıları bilgisayarların içine uçabilir.',
      },
      {
        word: 'pouches',
        turkish: 'keseler / paketler',
        exampleTr: 'Portakal suyu özel gümüş paketlerin içindedir.',
      },
      {
        word: 'straw',
        turkish: 'pipet',
        exampleTr: 'İçecekleri pipetle içerler.',
      },
      {
        word: 'unforgettable',
        turkish: 'unutulmaz',
        exampleTr: 'Mavi Dünya manzarası unutulmazdır.',
      },
    ],
    questions: [
      {
        id: 'read-a1-03-q1',
        type: 'main_idea',
        promptEn: 'What is this passage mainly about?',
        promptTr: 'Bu parça temel olarak ne hakkındadır?',
        options: [
          'How astronauts eat breakfast in space',
          'How to bake bread at home',
          'Why computers break on Earth',
          'How to build a big rocket',
        ],
        correctIndex: 0,
        explanationTr:
          'Parça, astronotların yerçekimsiz ortamda kahvaltılarını nasıl yaptıklarını anlatır.',
      },
      {
        id: 'read-a1-03-q2',
        type: 'detail',
        promptEn: 'Why do astronauts eat tortillas instead of normal bread?',
        promptTr: 'Astronotlar normal ekmek yerine neden tortilla (lavaş) yerler?',
        options: [
          'Tortillas taste like orange juice.',
          'Bread is too heavy to carry.',
          'Bread crumbs can fly into the computers.',
          'Tortillas glow in the dark.',
        ],
        correctIndex: 2,
        explanationTr:
          'Normal ekmeğin minik kırıntıları ("tiny crumbs") havada uçup bilgisayarlara girebilir.',
      },
      {
        id: 'read-a1-03-q3',
        type: 'true_false',
        promptEn: 'True or False: Astronauts drink orange juice from open glass cups.',
        promptTr: 'Doğru mu Yanlış mı: Astronotlar portakal suyunu açık cam bardaktan içer.',
        options: ['True', 'False'],
        correctIndex: 1,
        explanationTr:
          'Yanlış! İçecekler pipetli özel gümüş paketlerde ("special silver pouches with a straw") gelir.',
      },
      {
        id: 'read-a1-03-q4',
        type: 'vocab_in_context',
        promptEn: 'What does the word "float" mean in the passage?',
        promptTr: 'Parçada "float" kelimesi ne anlama gelir?',
        options: [
          'To fall down quickly',
          'To stay up and move gently in the air',
          'To cook in a hot pan',
          'To hide under a table',
        ],
        correctIndex: 1,
        explanationTr:
          'Yerçekimi olmadığı için yiyecekler ve kaşıklar havada süzülür ("float in the air").',
      },
      {
        id: 'read-a1-03-q5',
        type: 'sequence',
        promptEn: 'What does the passage describe right AFTER talking about tortillas?',
        promptTr: 'Parçada tortilla ekmeğinden hemen SONRA neden bahsedilir?',
        options: [
          'Drinks in silver pouches with a straw',
          'How spoons are made',
          'The view of blue Earth',
          'Sleeping inside a space tent',
        ],
        correctIndex: 0,
        explanationTr:
          'Tortilla cümlesinden hemen sonra portakal suyu gibi içeceklerin pipetli paketlerde olduğu anlatılır.',
      },
    ],
    reflectionPromptEn: 'What is one Turkish breakfast food you would love to bring to the space station?',
    reflectionPromptTr: 'Uzay istasyonuna götürmek isteyeceğin bir Türk kahvaltısı yiyeceği hangisi olurdu?',
  },

  {
    id: 'read-a1-04',
    slug: 'how-rainbows-are-made',
    level: 'A1',
    theme: 'science_space',
    emoji: '🌈',
    titleEn: 'How Rainbows Are Made',
    titleTr: 'Gökkuşağı Nasıl Oluşur?',
    sentences: [
      'After a sunny rain shower, look up at the sky!',
      'You might see a bright, colorful rainbow arching over the clouds.',
      'Rainbows happen when sunlight meets tiny drops of water in the air.',
      'Sunlight looks white, but it actually hides seven beautiful colors inside.',
      'When a ray of sunlight enters a raindrop, the water bends the light and splits it apart.',
      'Then we see red, orange, yellow, green, blue, indigo, and violet.',
      'To spot a rainbow, stand with the sun behind your back and look toward the rain.',
      'Nature paints with light and water!',
    ],
    glossary: [
      {
        word: 'shower',
        turkish: 'kısa süreli sağanak yağmur',
        exampleTr: 'Güneşli bir sağanak yağmurdan sonra gökyüzüne bak!',
      },
      {
        word: 'arching',
        turkish: 'kemer gibi uzanan',
        exampleTr: 'Gökkuşağı bulutların üzerinde kemer gibi uzanır.',
      },
      {
        word: 'sunlight',
        turkish: 'güneş ışığı',
        exampleTr: 'Güneş ışığı beyaz görünür ama içinde yedi renk saklar.',
      },
      {
        word: 'bends',
        turkish: 'büker / kırar',
        exampleTr: 'Yağmur damlası ışığı kırar ve renklerine ayırır.',
      },
      {
        word: 'splits',
        turkish: 'ayırır / böler',
        exampleTr: 'Su damlası beyaz ışığı yedi renge ayırır.',
      },
      {
        word: 'spot',
        turkish: 'fark etmek / görmek',
        exampleTr: 'Gökkuşağı görmek için sırtını güneşe dön.',
      },
    ],
    questions: [
      {
        id: 'read-a1-04-q1',
        type: 'main_idea',
        promptEn: 'What does this passage explain?',
        promptTr: 'Bu parça neyi açıklar?',
        options: [
          'Why winter snow is cold',
          'How sunlight and water drops create a rainbow',
          'How to mix paint in art class',
          'Why clouds turn gray at night',
        ],
        correctIndex: 1,
        explanationTr:
          'Parça, güneş ışığı ve havadaki yağmur damlalarının birleşerek nasıl gökkuşağı oluşturduğunu açıklar.',
      },
      {
        id: 'read-a1-04-q2',
        type: 'detail',
        promptEn: 'How many colors are hidden inside white sunlight?',
        promptTr: 'Beyaz güneş ışığının içinde kaç renk saklıdır?',
        options: ['Three', 'Five', 'Seven', 'Ten'],
        correctIndex: 2,
        explanationTr:
          'Metinde "it actually hides seven beautiful colors inside" (içinde yedi güzel renk saklar) denir.',
      },
      {
        id: 'read-a1-04-q3',
        type: 'true_false',
        promptEn: 'True or False: To see a rainbow, you should stand with the sun behind your back.',
        promptTr: 'Doğru mu Yanlış mı: Gökkuşağı görmek için sırtın güneşe dönük durmalısın.',
        options: ['True', 'False'],
        correctIndex: 0,
        explanationTr:
          'Doğru! "Stand with the sun behind your back and look toward the rain."',
      },
      {
        id: 'read-a1-04-q4',
        type: 'vocab_in_context',
        promptEn: 'In the passage, what does "splits it apart" mean?',
        promptTr: 'Parçada "splits it apart" ne anlama gelir?',
        options: [
          'Turns the light off',
          'Separates the light into different colors',
          'Freezes the raindrop into ice',
          'Makes the clouds disappear',
        ],
        correctIndex: 1,
        explanationTr:
          'Yağmur damlası beyaz ışığı farklı renklere ayırır ("splits it apart").',
      },
      {
        id: 'read-a1-04-q5',
        type: 'sequence',
        promptEn: 'What happens right BEFORE the seven colors appear?',
        promptTr: 'Yedi renk görünmeden hemen ÖNCE ne olur?',
        options: [
          'Sunlight enters a raindrop and bends.',
          'The moon rises in the sky.',
          'All the water dries up completely.',
          'People paint the clouds.',
        ],
        correctIndex: 0,
        explanationTr:
          'Önce güneş ışığı yağmur damlasına girip kırılır, ardından yedi rengi görürüz.',
      },
    ],
    reflectionPromptEn: 'Which color of the rainbow is your favorite, and what things in nature have that color?',
    reflectionPromptTr: 'Gökkuşağındaki en sevdiğin renk hangisi ve doğada o renkte neler var?',
  },

  // ── 3. Culture & World (A1) ────────────────────────────────────────────────
  {
    id: 'read-a1-05',
    slug: 'the-friendly-cats-of-istanbul',
    level: 'A1',
    theme: 'culture_world',
    emoji: '🕌',
    titleEn: 'The Friendly Cats of Istanbul',
    titleTr: 'İstanbul’un Dost Canlısı Kedileri',
    sentences: [
      'Istanbul is a lively city in Turkey, and it is famous for its friendly street cats.',
      'Thousands of cats live happily in parks, ferry piers, and sunny neighborhood streets.',
      'Shopkeepers put out bowls of clean water and crunchy food every morning.',
      'Kind neighbors even build cozy wooden cat houses for cold winter days.',
      'One tabby cat named Pamuk sleeps on a warm bookstore window in Kadıköy.',
      'Visitors from around the world smile and take photos of the relaxed cats.',
      'In Istanbul, the cats do not belong to just one person—the whole city loves and cares for them.',
    ],
    glossary: [
      {
        word: 'lively',
        turkish: 'canlı / hareketli',
        exampleTr: 'İstanbul canlı ve enerjik bir şehirdir.',
      },
      {
        word: 'ferry piers',
        turkish: 'vapur iskeleleri',
        exampleTr: 'Kediler parklarda ve vapur iskelelerinde yaşar.',
      },
      {
        word: 'shopkeepers',
        turkish: 'esnaflar / dükkan sahipleri',
        exampleTr: 'Esnaflar her sabah temiz su ve mama koyar.',
      },
      {
        word: 'cozy',
        turkish: 'rahat ve sıcacık',
        exampleTr: 'Komşular kış için sıcacık ahşap kedi evleri yapar.',
      },
      {
        word: 'tabby',
        turkish: 'tekir',
        exampleTr: 'Pamuk adındaki tekir kedi kitapçı camında uyur.',
      },
      {
        word: 'belong',
        turkish: 'ait olmak',
        exampleTr: 'Kediler tek bir kişiye değil, tüm şehre aittir.',
      },
    ],
    questions: [
      {
        id: 'read-a1-05-q1',
        type: 'main_idea',
        promptEn: 'What is the main message of this passage?',
        promptTr: 'Bu parçanın ana mesajı nedir?',
        options: [
          'Istanbul people care for their friendly street cats together.',
          'Bookstores in Kadıköy only sell cat books.',
          'Istanbul is always cold and snowy.',
          'Ferry piers are closed to visitors.',
        ],
        correctIndex: 0,
        explanationTr:
          'Metin, İstanbul’daki insanların hep birlikte sokak kedilerine sevgiyle baktığını anlatır.',
      },
      {
        id: 'read-a1-05-q2',
        type: 'detail',
        promptEn: 'Where does the tabby cat named Pamuk sleep?',
        promptTr: 'Pamuk adlı tekir kedi nerede uyur?',
        options: [
          'On a ferry boat',
          'Inside a grocery bag',
          'On a warm bookstore window in Kadıköy',
          'Under a park bench',
        ],
        correctIndex: 2,
        explanationTr:
          'Metinde "One tabby cat named Pamuk sleeps on a warm bookstore window in Kadıköy" denir.',
      },
      {
        id: 'read-a1-05-q3',
        type: 'true_false',
        promptEn: 'True or False: Neighbors build wooden cat houses to help cats in winter.',
        promptTr: 'Doğru mu Yanlış mı: Komşular kışın kedilere yardım etmek için ahşap kedi evleri yapar.',
        options: ['True', 'False'],
        correctIndex: 0,
        explanationTr:
          'Doğru! "Kind neighbors even build cozy wooden cat houses for cold winter days."',
      },
      {
        id: 'read-a1-05-q4',
        type: 'vocab_in_context',
        promptEn: 'What does "cozy" mean in the sentence about wooden cat houses?',
        promptTr: 'Ahşap kedi evleri cümlesindeki "cozy" kelimesi ne anlama gelir?',
        options: [
          'Wet and windy',
          'Warm, safe, and comfortable',
          'Tall and noisy',
          'Empty and dark',
        ],
        correctIndex: 1,
        explanationTr:
          '"Cozy" soğuk kış günlerinde sıcak, güvenli ve rahat anlamına gelir.',
      },
      {
        id: 'read-a1-05-q5',
        type: 'sequence',
        promptEn: 'What do shopkeepers do EVERY morning in the passage?',
        promptTr: 'Parçaya göre esnaflar HER sabah ne yapar?',
        options: [
          'They take photos of tourists.',
          'They close their shops early.',
          'They put out clean water and crunchy food.',
          'They ride the ferry to Kadıköy.',
        ],
        correctIndex: 2,
        explanationTr:
          'Esnaflar her sabah temiz su ve kıtır mama kaseleri koyarlar.',
      },
    ],
    reflectionPromptEn: 'Have you ever met a friendly street cat in your neighborhood? What did it look like?',
    reflectionPromptTr: 'Mahallende hiç dost canlısı bir sokak kedisiyle karşılaştın mı? Neye benziyordu?',
  },

  {
    id: 'read-a1-06',
    slug: 'cherry-blossom-picnic-in-japan',
    level: 'A1',
    theme: 'culture_world',
    emoji: '🌸',
    titleEn: 'Cherry Blossom Picnic in Japan',
    titleTr: 'Japonya’da Kiraz Çiçeği Pikniği',
    sentences: [
      'Every spring in Japan, pink cherry trees bloom across parks and riversides.',
      'Japanese people call this special flower "sakura."',
      'Families and friends gather under the trees for a joyful picnic called "hanami."',
      'They spread a big blue mat on the green grass and open pretty lunch boxes.',
      'Inside the boxes are rice balls, sweet strawberries, and warm green tea.',
      'Children laugh and try to catch soft pink petals falling like snow in the breeze.',
      'Cherry blossoms only stay for about two weeks, so everyone enjoys every sunny moment together.',
    ],
    glossary: [
      {
        word: 'bloom',
        turkish: 'çiçek açmak',
        exampleTr: 'Her bahar pembe kiraz ağaçları çiçek açar.',
      },
      {
        word: 'gather',
        turkish: 'bir araya gelmek / toplanmak',
        exampleTr: 'Aileler ve arkadaşlar ağaçların altında toplanır.',
      },
      {
        word: 'spread',
        turkish: 'sermek',
        exampleTr: 'Yeşil çimenlere büyük mavi bir örtü sererler.',
      },
      {
        word: 'rice balls',
        turkish: 'pirinç topları',
        exampleTr: 'Beslenme kutularının içinde pirinç topları vardır.',
      },
      {
        word: 'petals',
        turkish: 'çiçek yaprakları / taç yapraklar',
        exampleTr: 'Çocuklar düşen pembe çiçek yapraklarını yakalamaya çalışır.',
      },
      {
        word: 'breeze',
        turkish: 'hafif esinti / meltem',
        exampleTr: 'Yapraklar hafif esintide kar gibi süzülür.',
      },
    ],
    questions: [
      {
        id: 'read-a1-06-q1',
        type: 'main_idea',
        promptEn: 'What is this passage mainly about?',
        promptTr: 'Bu parça en çok ne hakkındadır?',
        options: [
          'How to grow strawberries in winter',
          'A joyful spring cherry blossom picnic tradition in Japan',
          'How to make warm green tea at school',
          'Building big parks near the ocean',
        ],
        correctIndex: 1,
        explanationTr:
          'Parça, Japonya’daki bahar kiraz çiçeği (sakura) pikniği geleneğini (hanami) anlatır.',
      },
      {
        id: 'read-a1-06-q2',
        type: 'detail',
        promptEn: 'What do Japanese people call the picnic under cherry trees?',
        promptTr: 'Japonlar kiraz ağaçlarının altındaki pikniğe ne ad verir?',
        options: ['Sakura', 'Hanami', 'Mochi', 'Breeze'],
        correctIndex: 1,
        explanationTr:
          'Çiçeğin adı "sakura", ağaçların altındaki pikniğin adı ise "hanami"dir.',
      },
      {
        id: 'read-a1-06-q3',
        type: 'true_false',
        promptEn: 'True or False: Cherry blossoms stay on the trees for six months.',
        promptTr: 'Doğru mu Yanlış mı: Kiraz çiçekleri ağaçlarda altı ay kalır.',
        options: ['True', 'False'],
        correctIndex: 1,
        explanationTr:
          'Yanlış! Kiraz çiçekleri sadece yaklaşık iki hafta ("about two weeks") kalır.',
      },
      {
        id: 'read-a1-06-q4',
        type: 'vocab_in_context',
        promptEn: 'What does "bloom" mean in the first sentence?',
        promptTr: 'İlk cümledeki "bloom" kelimesi ne anlama gelir?',
        options: [
          'To open up into flowers',
          'To lose all leaves',
          'To freeze in the snow',
          'To fall into the river',
        ],
        correctIndex: 0,
        explanationTr:
          'İlkbaharda pembe kiraz ağaçlarının çiçek açması "bloom" ile anlatılır.',
      },
      {
        id: 'read-a1-06-q5',
        type: 'sequence',
        promptEn: 'What do families do right BEFORE opening their lunch boxes?',
        promptTr: 'Aileler yemek kutularını açmadan hemen ÖNCE ne yapar?',
        options: [
          'They go home to sleep.',
          'They spread a big blue mat on the grass.',
          'They plant new trees.',
          'They wait for winter snow.',
        ],
        correctIndex: 1,
        explanationTr:
          'Önce yeşil çimenlere büyük mavi örtüyü sererler, sonra kutuları açarlar.',
      },
    ],
    reflectionPromptEn: 'If you had a spring picnic under pink trees, what three foods would you pack in your lunch box?',
    reflectionPromptTr: 'Pembe ağaçların altında bir bahar pikniği yapsan, piknik kutuna hangi üç yiyeceği koyardın?',
  },

  // ── 4. Mystery & Adventure (A1) ────────────────────────────────────────────
  {
    id: 'read-a1-07',
    slug: 'the-mystery-of-the-missing-bookmark',
    level: 'A1',
    theme: 'mystery_adventure',
    emoji: '🔍',
    titleEn: 'The Mystery of the Missing Bookmark',
    titleTr: 'Kayıp Kitap Ayracının Gizemi',
    sentences: [
      'Defne loves her sparkly purple bookmark with a gold star tassel.',
      'On Tuesday afternoon, she opens her adventure book, but the bookmark is gone!',
      'Defne puts on her detective hat and searches the whole bedroom.',
      'First, she checks under the desk and inside her green backpack.',
      'Nothing is there, except one tiny shiny thread near the sofa.',
      'Defne follows a trail of little clues into the hallway.',
      'Behind the curtains, she hears a soft purr.',
      'Her cheeky cat, Limon, is sitting right on the purple bookmark!',
      'Defne laughs and gives Limon a gentle hug.',
    ],
    glossary: [
      {
        word: 'bookmark',
        turkish: 'kitap ayracı',
        exampleTr: 'Defne mor simli kitap ayracını çok sever.',
      },
      {
        word: 'tassel',
        turkish: 'püskül',
        exampleTr: 'Ayracın ucunda altın yıldızlı bir püskül vardır.',
      },
      {
        word: 'searches',
        turkish: 'arar / araştırır',
        exampleTr: 'Defne tüm yatak odasını dikkatlice arar.',
      },
      {
        word: 'clues',
        turkish: 'ipuçları',
        exampleTr: 'Koridora doğru küçük ipuçlarını takip eder.',
      },
      {
        word: 'curtains',
        turkish: 'perdeler',
        exampleTr: 'Perdelerin arkasından yumuşak bir mırlama duyar.',
      },
      {
        word: 'cheeky',
        turkish: 'yaramaz / muzip',
        exampleTr: 'Muzip kedisi Limon ayracın üstünde oturmaktadır.',
      },
    ],
    questions: [
      {
        id: 'read-a1-07-q1',
        type: 'main_idea',
        promptEn: 'What is the story mainly about?',
        promptTr: 'Bu hikaye temel olarak ne hakkındadır?',
        options: [
          'Defne solving the mystery of her missing bookmark',
          'Defne buying a new adventure book',
          'Limon going outside to the garden',
          'Defne cleaning her green backpack',
        ],
        correctIndex: 0,
        explanationTr:
          'Hikaye, Defne’nin kaybolan mor kitap ayracını ipuçlarını takip ederek bulmasını anlatır.',
      },
      {
        id: 'read-a1-07-q2',
        type: 'detail',
        promptEn: 'Where does Defne finally find her bookmark?',
        promptTr: 'Defne kitap ayracını en sonunda nerede bulur?',
        options: [
          'Under her desk',
          'Inside her backpack',
          'Behind the curtains under her cat Limon',
          'Inside her adventure book',
        ],
        correctIndex: 2,
        explanationTr:
          'Perdelerin arkasında kedisi Limon mor ayracın üstünde oturmaktadır.',
      },
      {
        id: 'read-a1-07-q3',
        type: 'true_false',
        promptEn: 'True or False: Defne is very angry at Limon at the end.',
        promptTr: 'Doğru mu Yanlış mı: Defne hikayenin sonunda Limon’a çok kızar.',
        options: ['True', 'False'],
        correctIndex: 1,
        explanationTr:
          'Yanlış! Defne güler ve Limon’a nazikçe sarılır ("Defne laughs and gives Limon a gentle hug").',
      },
      {
        id: 'read-a1-07-q4',
        type: 'vocab_in_context',
        promptEn: 'What does the word "clues" mean in this story?',
        promptTr: 'Bu hikayede "clues" kelimesi ne anlama gelir?',
        options: [
          'Small hints that help solve a mystery',
          'Heavy books on a shelf',
          'Bright stars in the night sky',
          'Delicious snacks for cats',
        ],
        correctIndex: 0,
        explanationTr:
          '"Clues" bir gizemi çözmeye yardım eden küçük ipuçları demektir.',
      },
      {
        id: 'read-a1-07-q5',
        type: 'sequence',
        promptEn: 'What does Defne check FIRST?',
        promptTr: 'Defne İLK olarak nereye bakar?',
        options: [
          'Behind the hallway curtains',
          'Under the desk and inside her green backpack',
          'In the kitchen cupboard',
          'Under Limon’s cat bed',
        ],
        correctIndex: 1,
        explanationTr:
          'Metinde "First, she checks under the desk and inside her green backpack" denir.',
      },
    ],
    reflectionPromptEn: 'Have you ever lost something at home and found it in a funny place? Tell what happened!',
    reflectionPromptTr: 'Evde bir eşyanı kaybedip komik bir yerde bulduğun oldu mu? Ne olduğunu anlat!',
  },

  {
    id: 'read-a1-08',
    slug: 'secret-code-in-the-treehouse',
    level: 'A1',
    theme: 'mystery_adventure',
    emoji: '🌳',
    titleEn: 'Secret Code in the Treehouse',
    titleTr: 'Ağaç Evdeki Gizli Şifre',
    sentences: [
      'Zeynep and her brother Kerem have a wooden treehouse in their backyard.',
      'Today, they invent a secret club code so only members can enter.',
      'Every letter has a simple number: A is 1, B is 2, and C is 3.',
      'Zeynep writes a mystery note on yellow paper and tapes it to the ladder.',
      'Kerem climbs up, reads the numbers, and smiles brightly.',
      'The numbers spell one magic password: "CAT."',
      'He knocks three times and whispers the secret word through the small door.',
      'Zeynep opens the door with cookies and apple juice ready inside!',
    ],
    glossary: [
      {
        word: 'treehouse',
        turkish: 'ağaç ev',
        exampleTr: 'Zeynep ve Kerem’in arka bahçede ahşap bir ağaç evi vardır.',
      },
      {
        word: 'invent',
        turkish: 'icat etmek / uydurmak',
        exampleTr: 'Bugün gizli bir kulüp şifresi icat ederler.',
      },
      {
        word: 'ladder',
        turkish: 'merdiven',
        exampleTr: 'Zeynep sarı kağıttaki notu merdivene yapıştırır.',
      },
      {
        word: 'password',
        turkish: 'parola / şifre',
        exampleTr: 'Sayılar sihirli bir parolayı oluşturur: CAT.',
      },
      {
        word: 'knocks',
        turkish: 'kapıyı çalar',
        exampleTr: 'Kerem kapıyı üç kez çalar.',
      },
      {
        word: 'whispers',
        turkish: 'fısıldar',
        exampleTr: 'Gizli kelimeyi küçük kapıdan fısıldar.',
      },
    ],
    questions: [
      {
        id: 'read-a1-08-q1',
        type: 'main_idea',
        promptEn: 'What is this story mainly about?',
        promptTr: 'Bu hikaye temel olarak ne hakkındadır?',
        options: [
          'Two siblings making a secret number code for their treehouse',
          'A cat climbing a tall backyard tree',
          'How to bake apple cookies in the kitchen',
          'Building a new wooden ladder',
        ],
        correctIndex: 0,
        explanationTr:
          'Hikaye, Zeynep ve Kerem’in ağaç evleri için gizli bir sayı şifresi oluşturmasını anlatır.',
      },
      {
        id: 'read-a1-08-q2',
        type: 'detail',
        promptEn: 'What is the magic password in Zeynep’s note?',
        promptTr: 'Zeynep’in notundaki sihirli parola nedir?',
        options: ['DOG', 'SUN', 'CAT', 'FUN'],
        correctIndex: 2,
        explanationTr:
          'Metinde "The numbers spell one magic password: \'CAT.\'" denir.',
      },
      {
        id: 'read-a1-08-q3',
        type: 'true_false',
        promptEn: 'True or False: In their code, A is 1 and C is 3.',
        promptTr: 'Doğru mu Yanlış mı: Şifrelerinde A harfi 1, C harfi 3’tür.',
        options: ['True', 'False'],
        correctIndex: 0,
        explanationTr:
          'Doğru! "A is 1, B is 2, and C is 3."',
      },
      {
        id: 'read-a1-08-q4',
        type: 'vocab_in_context',
        promptEn: 'What does "whispers" mean in the story?',
        promptTr: 'Hikayede "whispers" kelimesi ne anlama gelir?',
        options: [
          'Shouts very loudly',
          'Speaks very softly and quietly',
          'Writes with a red pen',
          'Sings a fast song',
        ],
        correctIndex: 1,
        explanationTr:
          '"Whispers" çok kısık ve sessiz bir sesle fısıldamak demektir.',
      },
      {
        id: 'read-a1-08-q5',
        type: 'sequence',
        promptEn: 'What happens LAST in the story?',
        promptTr: 'Hikayede EN SON ne olur?',
        options: [
          'Zeynep tapes a yellow note to the ladder.',
          'Kerem climbs up the ladder.',
          'Kerem knocks three times.',
          'Zeynep opens the door with cookies and apple juice.',
        ],
        correctIndex: 3,
        explanationTr:
          'En son Zeynep kapıyı açar ve içeride kurabiye ile elma suyu hazırdır.',
      },
    ],
    reflectionPromptEn: 'If you had a secret club with your best friends, what password would you choose?',
    reflectionPromptTr: 'En yakın arkadaşlarınla gizli bir kulübün olsaydı, hangi parolayı seçerdin?',
  },

  // ── 5. Creativity & Sports (A1) ────────────────────────────────────────────
  {
    id: 'read-a1-09',
    slug: 'mayas-first-skateboard-trick',
    level: 'A1',
    theme: 'creativity_sports',
    emoji: '🛹',
    titleEn: "Maya's First Skateboard Trick",
    titleTr: 'Maya’nın İlk Kaykay Hareketi',
    sentences: [
      'Maya has a cool turquoise skateboard with star stickers on the bottom.',
      'Every Saturday morning, she practices in the smooth park near her house.',
      'Before she rides, Maya always puts on her helmet, knee pads, and wrist guards.',
      'Today, she wants to learn a gentle turn called a kickturn.',
      'On her first try, her foot slips and she steps onto the grass.',
      'Maya takes a deep breath and tries again with steady knees.',
      'On her fourth try, the front wheels lift slightly and the board turns smoothly!',
      'Maya cheers loudly because practice makes her braver every week.',
    ],
    glossary: [
      {
        word: 'smooth',
        turkish: 'pürüzsüz / düz',
        exampleTr: 'Maya evinin yakınındaki düz parkta pratik yapar.',
      },
      {
        word: 'helmet',
        turkish: 'kask',
        exampleTr: 'Kaymaya başlamadan önce her zaman kaskını takar.',
      },
      {
        word: 'knee pads',
        turkish: 'dizlikler',
        exampleTr: 'Güvenlik için dizliklerini ve bilekliklerini takar.',
      },
      {
        word: 'slips',
        turkish: 'kayar',
        exampleTr: 'İlk denemede ayağı kayar ve çime basar.',
      },
      {
        word: 'steady',
        turkish: 'dengeli / sağlam',
        exampleTr: 'Derin bir nefes alır ve sağlam dizlerle tekrar dener.',
      },
      {
        word: 'braver',
        turkish: 'daha cesur',
        exampleTr: 'Pratik yapmak onu her hafta daha cesur yapar.',
      },
    ],
    questions: [
      {
        id: 'read-a1-09-q1',
        type: 'main_idea',
        promptEn: 'What is the main lesson of Maya’s story?',
        promptTr: 'Maya’nın hikayesinin ana dersi nedir?',
        options: [
          'Keep practicing and you can learn new tricks.',
          'Skateboards are only for rainy days.',
          'You never need to wear a helmet.',
          'Star stickers make boards go faster.',
        ],
        correctIndex: 0,
        explanationTr:
          'Maya ilk denemede başaramasa da pes etmez ve pratik yaparak yeni hareketini öğrenir.',
      },
      {
        id: 'read-a1-09-q2',
        type: 'detail',
        promptEn: 'On which try does Maya finally do the kickturn smoothly?',
        promptTr: 'Maya kickturn hareketini kaçıncı denemede pürüzsüzce yapar?',
        options: [
          'Her first try',
          'Her second try',
          'Her fourth try',
          'Her tenth try',
        ],
        correctIndex: 2,
        explanationTr:
          'Metinde "On her fourth try, the front wheels lift slightly and the board turns smoothly!" denir.',
      },
      {
        id: 'read-a1-09-q3',
        type: 'true_false',
        promptEn: 'True or False: Maya forgets to wear her safety gear before riding.',
        promptTr: 'Doğru mu Yanlış mı: Maya kaymadan önce koruyucu ekipmanlarını takmayı unutur.',
        options: ['True', 'False'],
        correctIndex: 1,
        explanationTr:
          'Yanlış! Maya her zaman kaskını, dizliklerini ve bilekliklerini takar.',
      },
      {
        id: 'read-a1-09-q4',
        type: 'vocab_in_context',
        promptEn: 'What does "steady" mean in "with steady knees"?',
        promptTr: '"With steady knees" ifadesindeki "steady" kelimesi ne anlama gelir?',
        options: [
          'Cold and tired',
          'Balanced and firm',
          'Very fast and noisy',
          'Hidden under grass',
        ],
        correctIndex: 1,
        explanationTr:
          '"Steady" dengeli, sabit ve sağlam demektir.',
      },
      {
        id: 'read-a1-09-q5',
        type: 'sequence',
        promptEn: 'What does Maya do right AFTER her foot slips on the first try?',
        promptTr: 'İlk denemede ayağı kaydıktan hemen SONRA Maya ne yapar?',
        options: [
          'She goes home right away.',
          'She puts new stickers on her board.',
          'She takes a deep breath and tries again.',
          'She buys a new helmet.',
        ],
        correctIndex: 2,
        explanationTr:
          'Ayağı kaydıktan sonra Maya derin bir nefes alır ve tekrar dener.',
      },
    ],
    reflectionPromptEn: 'What is a sport or fun skill you want to practice and get better at?',
    reflectionPromptTr: 'Pratik yapıp daha iyi olmak istediğin bir spor veya eğlenceli bir beceri nedir?',
  },

  {
    id: 'read-a1-10',
    slug: 'the-surprise-birthday-cake',
    level: 'A1',
    theme: 'creativity_sports',
    emoji: '🎂',
    titleEn: 'The Surprise Birthday Cake',
    titleTr: 'Sürpriz Doğum Günü Pastası',
    sentences: [
      'Today is Dad’s birthday, and Ada wants to bake a surprise cake with Mom.',
      'They tie on matching polka-dot aprons and wash their hands.',
      'First, Ada cracks three fresh eggs into a big yellow bowl.',
      'Next, she mixes in flour, sugar, milk, and sweet cocoa powder.',
      'A little cloud of white flour lands right on Ada’s nose, and Mom giggles!',
      'While the chocolate cake bakes in the oven, the whole kitchen smells wonderful.',
      'After it cools, Ada decorates the top with fresh raspberries and ten colorful candles.',
      'When Dad walks in, he sees the cake and gives Ada the biggest smile.',
    ],
    glossary: [
      {
        word: 'aprons',
        turkish: 'mutfak önlükleri',
        exampleTr: 'Ada ve annesi puantiyeli mutfak önlüklerini bağlar.',
      },
      {
        word: 'cracks',
        turkish: 'kırar',
        exampleTr: 'Ada büyük sarı kaseye üç taze yumurta kırar.',
      },
      {
        word: 'flour',
        turkish: 'un',
        exampleTr: 'Küçük bir un bulutu Ada’nın burnuna konar.',
      },
      {
        word: 'giggles',
        turkish: 'kıkırdar / güler',
        exampleTr: 'Annesi Ada’nın burnundaki unu görünce kıkırdar.',
      },
      {
        word: 'cools',
        turkish: 'soğur',
        exampleTr: 'Kek fırından çıkıp soğuduktan sonra süslenir.',
      },
      {
        word: 'decorates',
        turkish: 'süsler',
        exampleTr: 'Ada pastanın üstünü ahududular ve mumlarla süsler.',
      },
    ],
    questions: [
      {
        id: 'read-a1-10-q1',
        type: 'main_idea',
        promptEn: 'What is this story mainly about?',
        promptTr: 'Bu hikaye temel olarak ne hakkındadır?',
        options: [
          'Ada and Mom baking a surprise chocolate cake for Dad',
          'Dad buying raspberries at the supermarket',
          'Ada sewing a new polka-dot apron',
          'A funny day at school',
        ],
        correctIndex: 0,
        explanationTr:
          'Hikaye, Ada’nın annesiyle birlikte babasına sürpriz bir çikolatalı doğum günü pastası yapmasını anlatır.',
      },
      {
        id: 'read-a1-10-q2',
        type: 'detail',
        promptEn: 'What fruit does Ada put on top of the cake?',
        promptTr: 'Ada pastanın üstüne hangi meyveyi koyar?',
        options: ['Bananas', 'Green apples', 'Fresh raspberries', 'Sweet oranges'],
        correctIndex: 2,
        explanationTr:
          'Metinde "Ada decorates the top with fresh raspberries" (taze ahududularla süsler) denir.',
      },
      {
        id: 'read-a1-10-q3',
        type: 'true_false',
        promptEn: 'True or False: Ada makes a strawberry cake with no chocolate.',
        promptTr: 'Doğru mu Yanlış mı: Ada çikolatasız, çilekli bir pasta yapar.',
        options: ['True', 'False'],
        correctIndex: 1,
        explanationTr:
          'Yanlış! Ada kakao tozu ekler ve çikolatalı bir pasta ("the chocolate cake") pişirir.',
      },
      {
        id: 'read-a1-10-q4',
        type: 'vocab_in_context',
        promptEn: 'What does "giggles" mean in the story?',
        promptTr: 'Hikayede "giggles" kelimesi ne anlama gelir?',
        options: [
          'Cries quietly',
          'Laughs softly in a happy, funny way',
          'Washes the dishes',
          'Opens the oven door',
        ],
        correctIndex: 1,
        explanationTr:
          '"Giggles" neşeli ve hafif bir şekilde kıkırdayarak gülmek demektir.',
      },
      {
        id: 'read-a1-10-q5',
        type: 'sequence',
        promptEn: 'When does Ada decorate the cake with raspberries and candles?',
        promptTr: 'Ada pastayı ahududu ve mumlarla ne zaman süsler?',
        options: [
          'Before cracking the eggs',
          'Before turning on the oven',
          'After the cake cools',
          'After Dad eats the cake',
        ],
        correctIndex: 2,
        explanationTr:
          'Pasta fırından çıkıp soğuduktan sonra ("After it cools") Ada üstünü süsler.',
      },
    ],
    reflectionPromptEn: 'If you could design your dream birthday cake, what flavor and toppings would it have?',
    reflectionPromptTr: 'Hayalindeki doğum günü pastasını tasarlayabilsen hangi aromada ve hangi süslemelerle olurdu?',
  },

  // ── 6. Friendship & Everyday Life (A1) ─────────────────────────────────────
  {
    id: 'read-a1-11',
    slug: 'the-new-girl-in-class-4b',
    level: 'A1',
    theme: 'friendship_life',
    emoji: '🤝',
    titleEn: 'The New Girl in Class 4B',
    titleTr: '4B Sınıfındaki Yeni Kız',
    sentences: [
      'On Monday morning, a new student walks into Class 4B.',
      'Her name is Sofia, and her family just moved from another town.',
      'She looks quiet and holds her notebook close to her chest.',
      'Selin notices that Sofia looks a little shy at her desk.',
      'At break time, Selin walks over with a warm smile and says, "Hi! Would you like to sit with me?"',
      'Sofia smiles back right away.',
      'They discover that they both love drawing cute animals and reading comic books.',
      'By the afternoon bell, Sofia does not feel nervous anymore—she already has a new best friend!',
    ],
    glossary: [
      {
        word: 'moved',
        turkish: 'taşındı',
        exampleTr: 'Sofia’nın ailesi başka bir şehirden yeni taşındı.',
      },
      {
        word: 'notices',
        turkish: 'fark eder',
        exampleTr: 'Selin, Sofia’nın biraz utangaç göründüğünü fark eder.',
      },
      {
        word: 'shy',
        turkish: 'utangaç',
        exampleTr: 'Yeni okulda ilk gün biraz utangaç hissetmek doğaldır.',
      },
      {
        word: 'break time',
        turkish: 'teneffüs',
        exampleTr: 'Teneffüste Selin gülümseyerek yanına gider.',
      },
      {
        word: 'discover',
        turkish: 'keşfetmek',
        exampleTr: 'İkisinin de sevimli hayvanlar çizmeyi sevdiğini keşfederler.',
      },
      {
        word: 'nervous',
        turkish: 'gergin / heyecanlı',
        exampleTr: 'Öğleden sonra zili çaldığında Sofia artık gergin hissetmez.',
      },
    ],
    questions: [
      {
        id: 'read-a1-11-q1',
        type: 'main_idea',
        promptEn: 'What is this story mainly about?',
        promptTr: 'Bu hikaye temel olarak ne hakkındadır?',
        options: [
          'A kind welcome that starts a new friendship',
          'A difficult math test on Monday',
          'How to draw a big blue whale',
          'A girl losing her notebook at school',
        ],
        correctIndex: 0,
        explanationTr:
          'Hikaye, Selin’in yeni gelen Sofia’ya nazik davranmasıyla başlayan güzel bir arkadaşlığı anlatır.',
      },
      {
        id: 'read-a1-11-q2',
        type: 'detail',
        promptEn: 'What two hobbies do Selin and Sofia both love?',
        promptTr: 'Selin ve Sofia’nın ikisinin de sevdiği iki hobi nedir?',
        options: [
          'Playing tennis and baking cakes',
          'Drawing cute animals and reading comic books',
          'Singing songs and riding bikes',
          'Swimming and collecting rocks',
        ],
        correctIndex: 1,
        explanationTr:
          'Metinde ikisinin de sevimli hayvanlar çizmeyi ve çizgi roman okumayı sevdiği söylenir.',
      },
      {
        id: 'read-a1-11-q3',
        type: 'true_false',
        promptEn: 'True or False: Sofia still feels very nervous at the end of the day.',
        promptTr: 'Doğru mu Yanlış mı: Sofia günün sonunda hâlâ çok gergin hisseder.',
        options: ['True', 'False'],
        correctIndex: 1,
        explanationTr:
          'Yanlış! Öğleden sonra ziline kadar Sofia artık gergin hissetmez, yeni bir arkadaş edinmiştir.',
      },
      {
        id: 'read-a1-11-q4',
        type: 'vocab_in_context',
        promptEn: 'What does "discover" mean in the story?',
        promptTr: 'Hikayede "discover" kelimesi ne anlama gelir?',
        options: [
          'To forget something quickly',
          'To find out something new',
          'To hide a comic book',
          'To run across the playground',
        ],
        correctIndex: 1,
        explanationTr:
          '"Discover" yeni bir şeyi fark etmek, keşfetmek demektir.',
      },
      {
        id: 'read-a1-11-q5',
        type: 'sequence',
        promptEn: 'When does Selin invite Sofia to sit with her?',
        promptTr: 'Selin, Sofia’yı ne zaman yanına oturmaya davet eder?',
        options: [
          'Before school starts',
          'At break time',
          'On Tuesday afternoon',
          'After the last bell rings',
        ],
        correctIndex: 1,
        explanationTr:
          'Teneffüste ("At break time") Selin gülümseyerek Sofia’nın yanına gider.',
      },
    ],
    reflectionPromptEn: 'How can you make a new student in your class feel welcome and happy?',
    reflectionPromptTr: 'Sınıfına yeni gelen bir arkadaşının kendini hoş karşılanmış ve mutlu hissetmesi için ne yapabilirsin?',
  },

  {
    id: 'read-a1-12',
    slug: 'designing-my-dream-desk',
    level: 'A1',
    theme: 'friendship_life',
    emoji: '✏️',
    titleEn: 'Designing My Dream Desk',
    titleTr: 'Hayalimdeki Çalışma Masasını Tasarlamak',
    sentences: [
      'On Sunday afternoon, Mira decides to organize her messy study desk.',
      'First, she clears away old papers and wipes the wooden top until it shines.',
      'Next, she sorts her colored pencils into a cute cat-shaped cup.',
      'She places a small green cactus near the sunny window for a cheerful touch.',
      'On the wall above the desk, Mira pins a bright corkboard with her favorite drawings and weekly goals.',
      'She also adds a cozy yellow lamp for evening reading time.',
      'When Mira sits down with her English notebook, her dream desk feels calm, tidy, and inspiring!',
    ],
    glossary: [
      {
        word: 'organize',
        turkish: 'düzenlemek',
        exampleTr: 'Mira dağınık çalışma masasını düzenlemeye karar verir.',
      },
      {
        word: 'messy',
        turkish: 'dağınık',
        exampleTr: 'Masadaki eski kağıtları toplayıp dağınıklığı giderir.',
      },
      {
        word: 'sorts',
        turkish: 'ayırır / sınıflandırır',
        exampleTr: 'Renkli kalemlerini kedi şeklindeki kalemliğe yerleştirir.',
      },
      {
        word: 'corkboard',
        turkish: 'mantar pano',
        exampleTr: 'Duvara çizimlerini astığı parlak bir mantar pano koyar.',
      },
      {
        word: 'tidy',
        turkish: 'derli toplu / düzenli',
        exampleTr: 'Hayalindeki masa artık sakin ve derli topludur.',
      },
      {
        word: 'inspiring',
        turkish: 'ilham verici',
        exampleTr: 'Düzenli bir masa çalışmak için çok ilham vericidir.',
      },
    ],
    questions: [
      {
        id: 'read-a1-12-q1',
        type: 'main_idea',
        promptEn: 'What is this passage mainly about?',
        promptTr: 'Bu parça temel olarak ne hakkındadır?',
        options: [
          'Mira turning her messy desk into a tidy, inspiring study space',
          'Mira buying a real pet cat',
          'How to water a big garden',
          'Writing a long story at school',
        ],
        correctIndex: 0,
        explanationTr:
          'Parça, Mira’nın dağınık masasını düzenli ve ilham verici bir çalışma köşesine dönüştürmesini anlatır.',
      },
      {
        id: 'read-a1-12-q2',
        type: 'detail',
        promptEn: 'What does Mira put near the sunny window?',
        promptTr: 'Mira güneşli pencerenin yanına ne koyar?',
        options: [
          'A yellow lamp',
          'A small green cactus',
          'Her English notebook',
          'A pile of old papers',
        ],
        correctIndex: 1,
        explanationTr:
          'Metinde "She places a small green cactus near the sunny window" denir.',
      },
      {
        id: 'read-a1-12-q3',
        type: 'true_false',
        promptEn: 'True or False: Mira puts her colored pencils in a cat-shaped cup.',
        promptTr: 'Doğru mu Yanlış mı: Mira renkli kalemlerini kedi şeklindeki bir kalemliğe koyar.',
        options: ['True', 'False'],
        correctIndex: 0,
        explanationTr:
          'Doğru! "Next, she sorts her colored pencils into a cute cat-shaped cup."',
      },
      {
        id: 'read-a1-12-q4',
        type: 'vocab_in_context',
        promptEn: 'Which word in the story is the opposite of "messy"?',
        promptTr: 'Hikayedeki hangi kelime "messy" (dağınık) kelimesinin zıttıdır?',
        options: ['Sunny', 'Wooden', 'Tidy', 'Weekly'],
        correctIndex: 2,
        explanationTr:
          '"Messy" dağınık, "tidy" ise derli toplu ve düzenli demektir.',
      },
      {
        id: 'read-a1-12-q5',
        type: 'sequence',
        promptEn: 'What does Mira do FIRST when organizing her desk?',
        promptTr: 'Mira masasını düzenlerken İLK olarak ne yapar?',
        options: [
          'She adds a cozy yellow lamp.',
          'She clears away old papers and wipes the wooden top.',
          'She pins her favorite drawings on the wall.',
          'She opens her English notebook.',
        ],
        correctIndex: 1,
        explanationTr:
          'İlk olarak ("First") eski kağıtları kaldırır ve ahşap masayı parlayana kadar siler.',
      },
    ],
    reflectionPromptEn: 'What is one special item you would put on your dream study desk?',
    reflectionPromptTr: 'Hayalindeki çalışma masasına koyacağın en özel eşya ne olurdu?',
  },
];
