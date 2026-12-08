// ============================================================
// data.js — all lesson content (vocabulary, questions, games)
// ============================================================

// ---------- lesson data: vocabulary ----------
const DAY=[['🌅','wake up','I wake up at seven.'],['🙆','get up','He gets up at eight.'],['🚿','have a shower','She has a shower.'],['🪥','brush my teeth','I brush my teeth.'],['👕','get dressed','They get dressed.'],['🥣','have breakfast','We have breakfast.'],['🎒','go to school','I go to school.'],['📚','have lessons','She has lessons.'],['🍽️','have lunch','We have lunch at school.'],['📖','do my homework','He does his homework.'],['🛝','play with friends','They play with friends.'],['🍲','have dinner','I have dinner at six.'],['📺','watch TV','She watches TV.'],['📕','read a book','We read a book.'],['🎧','listen to music','He listens to music.'],['🛏️','go to bed','I go to bed at nine.'],['🪴','water the plants','I water the plants.'],['🐱','feed the cat','I feed the cat.'],['🧺','tidy my room','I tidy my room on Saturday.'],['🚌','take the bus','I take the bus to school.']];
const SCHOOL=[['🖊️','pen','My pen is blue.'],['✏️','pencil','A pencil is yellow.'],['🧽','eraser','The eraser is pink.'],['📏','ruler','The ruler is long.'],['📖','book','The book is big.'],['📓','notebook','My notebook is purple.'],['🎒','bag','My bag is heavy.'],['📦','pencil case','My pencil case is small.'],['✂️','scissors','Scissors are sharp.'],['🧴','glue','The glue is white.'],['🖍️','crayons','I have twelve crayons.'],['🪑','chair','The chair is small.'],['🗄️','desk','The desk is brown.'],['🕐','clock','The clock is on the wall.'],['💻','computer','The computer is new.'],['🖼️','board','The board is white.'],['🖍️','highlighter','The highlighter is yellow.'],['🔖','bookmark','I use a bookmark.'],['🩹','sticky notes','Sticky notes are small.'],['📎','paper clip','The paper clip is metal.']];
const HOUSE=[['🛏️','bed','My bed is soft.'],['🛋️','sofa','The sofa is big.'],['🍽️','table','We eat at the table.'],['🪑','chair','The chair is in the kitchen.'],['💡','lamp','The lamp is on the desk.'],['📺','TV','The TV is in the living room.'],['🧊','fridge','The fridge is cold.'],['🚪','door','The door is open.'],['🪟','window','The window is clean.'],['🚿','shower','The shower is in the bathroom.'],['🛁','bath','The bath is warm.'],['🚽','toilet','The toilet is white.'],['🪞','mirror','The mirror is big.'],['🪴','plant','The plant is green.'],['🗄️','cupboard','The cupboard is full.'],['🖼️','picture','The picture is on the wall.'],['🪜','stairs','The stairs are long.'],['🌳','garden','The garden is green.'],['🔑','key','My key is small.'],['🛌','blanket','The blanket is warm.']];
const COUNTRIES=[['🇬🇧','the UK','British','London'],['🇺🇸','the USA','American','Washington'],['🇪🇸','Spain','Spanish','Madrid'],['🇫🇷','France','French','Paris'],['🇮🇹','Italy','Italian','Rome'],['🇯🇵','Japan','Japanese','Tokyo'],['🇨🇳','China','Chinese','Beijing'],['🇧🇷','Brazil','Brazilian','Brasília'],['🇪🇬','Egypt','Egyptian','Cairo'],['🇦🇺','Australia','Australian','Canberra'],['🇩🇪','Germany','German','Berlin'],['🇲🇽','Mexico','Mexican','Mexico City']];
const HOBBIES=[['📖','reading','I like reading.'],['🏊','swimming','She likes swimming.'],['🎨','drawing','He likes drawing.'],['💃','dancing','They like dancing.'],['🎤','singing','I like singing.'],['⚽','playing football','He likes playing football.'],['🚴','cycling','She likes cycling.'],['🍳','cooking','Mum likes cooking.'],['🎮','playing games','My brother likes playing games.'],['🎧','listening to music','I like listening to music.'],['🖌️','painting','She likes painting.'],['📷','taking photos','He likes taking photos.'],['🌱','gardening','She likes gardening.'],['🛹','skateboarding','He likes skateboarding.'],['📦','collecting stickers','I like collecting stickers.'],['🎲','board games','We like board games.']];
const ADJS=[['big','🐘'],['small','🐭'],['tall','🦒'],['short','🐣'],['fast','🐆'],['slow','🐢'],['happy','😊'],['sad','😢'],['easy','🌟'],['difficult','🤔'],['hot','☀️'],['cold','❄️'],['old','👴'],['new','✨'],['clean','🧼'],['dirty','🦠'],['long','📏'],['young','👶'],['strong','💪'],['weak','😴'],['funny','🤪'],['serious','😐']];// ---------- lesson data: question pools ----------
const DAY_Q=[{q:'What do you do at 7 in the morning?',choices:['wake up','go to bed','have dinner'],a:0},{q:'I ___ my teeth twice a day.',choices:['brush','go','play'],a:0},{q:'She ___ to school at eight.',choices:['go','goes','going'],a:1},{q:'They ___ TV in the evening.',choices:['watches','watch','watching'],a:1},{q:'___ you do your homework?',choices:['Does','Do','Is'],a:1},{q:'He ___ up at seven.',choices:['get','gets','getting'],a:1},{q:'We ___ breakfast at eight.',choices:['have','has','having'],a:0},{q:'___ she go to bed at nine?',choices:['Do','Does','Is'],a:1},{q:'They ___ football after school.',choices:['play','plays','playing'],a:0},{q:'I ___ to music in my room.',choices:['listen','listens','listening'],a:0}];
const SIMPLE_Q=[{q:'She ___ to school by bus.',choices:['go','goes','going'],a:1},{q:'They ___ football on Sunday.',choices:['plays','play','playing'],a:1},{q:'He ___ not like spiders.',choices:['do','does','is'],a:1},{q:'___ your mum cook?',choices:['Does','Do','Is'],a:0},{q:'We ___ up at seven.',choices:['get','gets','getting'],a:0},{q:'My brother ___ video games.',choices:['play','plays','playing'],a:1},{q:'The dog ___ fast.',choices:['run','runs','running'],a:1},{q:'I ___ TV in the evening.',choices:['watch','watches','watching'],a:0},{q:'___ they like pizza?',choices:['Does','Do','Are'],a:1},{q:'She ___ not drink milk.',choices:['do','does','is'],a:1},{q:'You ___ English very well.',choices:['speak','speaks','speaking'],a:0},{q:'___ he play football?',choices:['Do','Does','Is'],a:1}];
const CONT_Q=[{q:'I ___ reading a book now.',choices:['am','is','are'],a:0},{q:'She ___ dancing.',choices:['am','is','are'],a:1},{q:'They ___ watching TV.',choices:['is','am','are'],a:2},{q:'He is ___ (run) fast.',choices:['run','runs','running'],a:2},{q:'We are ___ (swim).',choices:['swim','swims','swimming'],a:2},{q:'___ you doing your homework?',choices:['Are','Is','Am'],a:0},{q:'The cat ___ sleeping.',choices:['is','are','am'],a:0},{q:'I am ___ (draw) a picture.',choices:['draw','drawing','draws'],a:1},{q:'___ it raining?',choices:['Is','Are','Am'],a:0},{q:'They are ___ (play) football.',choices:['play','playing','plays'],a:1},{q:'She is ___ (cook) dinner.',choices:['cook','cooking','cooks'],a:1},{q:'We ___ not watching TV.',choices:['are','is','am'],a:0}];
const ADJ_Q=[{q:'The elephant is ___.',choices:['small','big','short'],a:1},{q:'A mouse is ___.',choices:['big','small','tall'],a:1},{q:'The cheetah is ___.',choices:['slow','fast','sad'],a:1},{q:'This exercise is ___. I can do it!',choices:['difficult','easy','slow'],a:1},{q:'The baby is ___. She is crying.',choices:['happy','sad','fast'],a:1},{q:'The ruler is ___.',choices:['short','long','small'],a:1},{q:'My grandma is ___.',choices:['young','old','new'],a:1},{q:'The water is ___. I can drink it.',choices:['hot','cold','big'],a:1},{q:'The puppy is ___. It can run fast.',choices:['weak','strong','slow'],a:1},{q:'The clown is ___. He makes us laugh.',choices:['serious','funny','sad'],a:1}];
const SCHOOL_Q=[{q:'You write with a ___.',choices:['pen','bed','sofa'],a:0},{q:'A ___ is long and straight.',choices:['ruler','lamp','fridge'],a:0},{q:'You put your books in your ___.',choices:['bag','bath','table'],a:0},{q:'The ___ is on the wall.',choices:['clock','plant','door'],a:0},{q:'You cut with ___.',choices:['scissors','glue','crayons'],a:0},{q:'A ___ is big and you read it.',choices:['book','pencil','eraser'],a:0}];
const HOUSE_Q=[{q:'You sleep in a ___.',choices:['bed','sofa','desk'],a:0},{q:'The ___ is cold.',choices:['fridge','lamp','TV'],a:0},{q:'You watch ___.',choices:['TV','book','pencil'],a:0},{q:'The ___ is in the bathroom.',choices:['shower','book','bag'],a:0},{q:'You look in a ___.',choices:['mirror','window','clock'],a:0},{q:'You sit on a ___.',choices:['sofa','fridge','door'],a:0}];const COUNTRY_Q=[{q:'I live in Spain. I am ___.',choices:['Spain','Spanish','Spaniard'],a:1},{q:'Paris is the capital of ___.',choices:['France','Italy','Japan'],a:0},{q:'I am from Japan. I am ___.',choices:['Japanese','Chinese','Brazilian'],a:0},{q:'London is in ___.',choices:['the UK','the USA','Brazil'],a:0},{q:'I live in Brazil. I am ___.',choices:['Brazilian','British','German'],a:0},{q:'Cairo is the capital of ___.',choices:['Egypt','Mexico','France'],a:0},{q:'Berlin is the capital of ___.',choices:['Germany','Australia','China'],a:0},{q:'I am from Mexico. I am ___.',choices:['Mexican','Spanish','Italian'],a:0}];
const HOBBY_Q=[{q:'I like ___ (swim).',choices:['swim','swims','swimming'],a:2},{q:'She likes ___ (draw).',choices:['draw','drawing','draws'],a:1},{q:'He likes playing ___.',choices:['football','bed','lamp'],a:0},{q:'They like ___ to music.',choices:['listen','listening','listens'],a:1},{q:'My mum likes ___ (cook).',choices:['cook','cooking','cooks'],a:1},{q:'I like ___ photos.',choices:['take','taking','takes'],a:1}];
const READ1_Q=[{q:'Where does Mia live?',choices:['London','Paris','Madrid'],a:0},{q:'What time does she get up?',choices:['seven','six','eight'],a:0},{q:'What does she do after school?',choices:['watches TV','does her homework','plays football'],a:1},{q:'Mia ___ English and art.',choices:['like','likes','is'],a:1},{q:'She goes to bed at ___.',choices:['eight','nine','ten'],a:1},{q:'Mia is ___ years old.',choices:['ten','nine','twelve'],a:0}];
const READ2_Q=[{q:'It is ___ morning.',choices:['Saturday','Monday','Sunday'],a:0},{q:'Dad is ___ breakfast.',choices:['cooking','reads','plays'],a:0},{q:'Mum is ___ a book.',choices:['reading','drawing','sleeping'],a:0},{q:'The cat is ___ on the sofa.',choices:['sleeping','playing','eating'],a:0},{q:'Mia is ___ a picture.',choices:['drawing','reading','cooking'],a:0},{q:'They are all ___.',choices:['happy','sad','tired'],a:0}];
const READ3_Q=[{q:"Mia's bag is blue and ___.",choices:['small','big','short'],a:1},{q:'She has a pencil, a ruler, an eraser and three ___.',choices:['books','bags','lamps'],a:0},{q:'Her bed is under the ___.',choices:['window','sofa','table'],a:0},{q:'The lamp is ___ the desk.',choices:['under','on','in'],a:1},{q:'Her room is small but ___.',choices:['dirty','clean','big'],a:1},{q:'The bag is ___.',choices:['heavy','light','empty'],a:0}];
const READ4_Q=[{q:'Leo is from ___.',choices:['Spain','France','Italy'],a:0},{q:'Leo is ___ and funny.',choices:['tall','short','sad'],a:0},{q:'Leo likes football and ___.',choices:['drawing','reading','swimming'],a:0},{q:'Mia is from ___.',choices:['the UK','Spain','Germany'],a:0},{q:'Mia is short and ___.',choices:['kind','angry','weak'],a:0},{q:'Mia likes reading and ___.',choices:['swimming','dancing','cooking'],a:0}];
const GAME_Q=[{q:'She ___ to school.',choices:['goes','go','going'],a:0},{q:'They are ___ TV.',choices:['watch','watches','watching'],a:2},{q:'I like ___ (swim).',choices:['swim','swims','swimming'],a:2},{q:'The elephant is ___.',choices:['small','big','short'],a:1},{q:'I live in Spain. I am ___.',choices:['Spain','Spanish','Spaniard'],a:1},{q:'He ___ up at seven.',choices:['get','gets','getting'],a:1},{q:'___ are you? I am fine.',choices:['How','What','Where'],a:0},{q:'My favourite ___.',choices:['hobby','hobbis','hobbies'],a:0},{q:'The ___ is cold.',choices:['lamp','fridge','picture'],a:1},{q:'You write with a ___.',choices:['pencil','desk','sofa'],a:0}];
const ODD_Q=[{q:'Which is different? pen / pencil / apple',choices:['pen','pencil','apple'],a:2},{q:'Which is different? bed / sofa / car',choices:['bed','sofa','car'],a:2},{q:'Which is different? Spain / French / Japan',choices:['Spain','French','Japan'],a:1},{q:'Which is different? swimming / reading / table',choices:['swimming','reading','table'],a:2},{q:'Which is different? hot / cold / happily',choices:['hot','cold','happily'],a:2},{q:'Which is different? lamp / fridge / school',choices:['lamp','fridge','school'],a:2}];
const REVIEW_Q=[{q:'She ___ football on Sunday.',choices:['plays','play','playing'],a:0},{q:'I ___ reading now.',choices:['am','is','are'],a:0},{q:"They ___ like spiders.",choices:["don't","doesn't",'not'],a:0},{q:'The cheetah is ___.',choices:['slow','fast','sad'],a:1},{q:'He is ___ (run).',choices:['run','runs','running'],a:2},{q:'I live in Japan. I am ___.',choices:['Japan','Japanese','Japanesy'],a:1},{q:'___ you go to school?',choices:['Does','Do','Is'],a:1},{q:'My favourite hobby is ___.',choices:['swim','swimming','swims'],a:1},{q:'She ___ to school by bus.',choices:['go','goes','going'],a:1},{q:'They are ___ TV.',choices:['watch','watches','watching'],a:2},{q:'The elephant is ___.',choices:['small','big','short'],a:1},{q:'I ___ up at seven.',choices:['get','gets','getting'],a:0},{q:'We are ___ (cook) dinner.',choices:['cook','cooking','cooks'],a:1},{q:'I am from Italy. I am ___.',choices:['Italian','Italy','Italiano'],a:0},{q:'The cat is ___ on the sofa.',choices:['sleep','sleeping','sleeps'],a:1},{q:'___ she like pizza?',choices:['Do','Does','Is'],a:1}];// ---------- lesson data: games & speaking ----------
const ADJ_PAIRS=[['big','small'],['tall','short'],['fast','slow'],['happy','sad'],['easy','difficult'],['hot','cold'],['old','new'],['clean','dirty'],['long','short'],['strong','weak'],['funny','serious']];
const COUNTRY_PAIRS=[['Spain','Spanish'],['France','French'],['Italy','Italian'],['Japan','Japanese'],['China','Chinese'],['Brazil','Brazilian'],['Egypt','Egyptian'],['Australia','Australian']];
const HOBBY_PAIRS=[['reading','📖'],['swimming','🏊'],['drawing','🎨'],['dancing','💃'],['singing','🎤'],['football','⚽'],['cycling','🚴'],['cooking','🍳'],['painting','🖌️'],['taking photos','📷']];
const GAME_PAIRS=[['pencil','✏️'],['ruler','📏'],['sofa','🛋️'],['lamp','💡'],['fridge','🧊'],['mirror','🪞'],['shower','🚿'],['plant','🪴'],['desk','🗄️'],['board','🖼️']];
const SCHOOL_SORT=[{v:'pencil',cat:'school'},{v:'bag',cat:'school'},{v:'ruler',cat:'school'},{v:'book',cat:'school'},{v:'eraser',cat:'school'},{v:'scissors',cat:'school'},{v:'sofa',cat:'house'},{v:'lamp',cat:'house'},{v:'fridge',cat:'house'},{v:'bed',cat:'house'},{v:'TV',cat:'house'},{v:'mirror',cat:'house'}];
const HOUSE_SORT=[{v:'bed',cat:'house'},{v:'TV',cat:'house'},{v:'table',cat:'house'},{v:'mirror',cat:'house'},{v:'sofa',cat:'house'},{v:'cupboard',cat:'house'},{v:'pencil',cat:'school'},{v:'book',cat:'school'},{v:'computer',cat:'school'},{v:'scissors',cat:'school'},{v:'clock',cat:'school'},{v:'bag',cat:'school'}];
const BUILDER_SENTS=[{words:['She','is','dancing.'],text:'She is dancing.',hint:'She / is / dancing.'},{words:['They','are','playing','football.'],text:'They are playing football.',hint:'They / are / playing / football.'},{words:['I','am','reading','a','book.'],text:'I am reading a book.',hint:'I / am / reading / a / book.'},{words:['He','is','not','sleeping.'],text:'He is not sleeping.',hint:'He / is / not / sleeping.'},{words:['We','are','cooking','dinner.'],text:'We are cooking dinner.',hint:'We / are / cooking / dinner.'}];
const BUILDER_SENTS2=[{words:['The','cat','is','sleeping.'],text:'The cat is sleeping.',hint:'The / cat / is / sleeping.'},{words:['I','am','brushing','my','teeth.'],text:'I am brushing my teeth.',hint:'I / am / brushing / my / teeth.'},{words:['They','are','watching','TV.'],text:'They are watching TV.',hint:'They / are / watching / TV.'},{words:['She','is','not','running.'],text:'She is not running.',hint:'She / is / not / running.'},{words:['We','are','having','breakfast.'],text:'We are having breakfast.',hint:'We / are / having / breakfast.'}];
const SPELL_ITEMS=[{em:'✏️',a:'pencil',hint:'You write with it.'},{em:'🧽',a:'eraser',hint:'It cleans pencil marks.'},{em:'📏',a:'ruler',hint:'It is long and straight.'},{em:'🎒',a:'bag',hint:'You carry it on your back.'},{em:'🛋️',a:'sofa',hint:'It is in the living room.'},{em:'💡',a:'lamp',hint:'It gives light.'},{em:'🧊',a:'fridge',hint:'It is cold.'},{em:'🪞',a:'mirror',hint:'You see yourself.'},{em:'🖍️',a:'crayons',hint:'You colour with them.'},{em:'✂️',a:'scissors',hint:'You cut with them.'}];
const SPEAK_PHRASES=['Hello! My name is Luna.','I am ten years old.','I live in a house with my family.','I go to school in the morning.','I like reading and drawing.','Now I am learning English.','This is my school bag.','I have a big and happy family.','My favourite hobby is dancing.','Goodbye! See you soon!'];
const SPEAK_QS=[{q:"What's your name?",a:"My name is ..."},{q:'How old are you?',a:'I am ten years old.'},{q:'Where do you live?',a:'I live in a house.'},{q:'What do you do in the morning?',a:'I wake up, brush my teeth and have breakfast.'},{q:'What are you doing now?',a:'I am learning English!'},{q:'What time do you go to school?',a:'I go to school at eight.'},{q:"What's your favourite hobby?",a:'My favourite hobby is drawing.'},{q:'What sports do you like?',a:'I like football and swimming.'},{q:"What's in your school bag?",a:'A pencil, a ruler and two books.'},{q:'Describe your room.',a:'My room is small and clean.'},{q:"What's your favourite colour?",a:'My favourite colour is pink.'},{q:'What do you eat for breakfast?',a:'I have bread and milk.'},{q:'What is your family like?',a:'I have a big and happy family.'},{q:'Which country do you like?',a:'I like Japan. It is beautiful.'},{q:'Where are you from?',a:'I am from Spain.'},{q:'What can you do well?',a:'I can draw and swim.'},{q:'What do you do after school?',a:'I do my homework and play with friends.'},{q:'Is it raining now?',a:'Yes, it is. / No, it isn’t.'},{q:'What is your friend like?',a:'She is kind and funny.'},{q:'Do you like English?',a:'Yes, I do. It is easy and fun!'}];
const ROLEPLAYS=[
 {em:'🎒',title:'At school',scene:'You forgot your pencil. Ask your friend for one.',roles:'You and a friend.',phrases:['Can I use your pencil, please?','Yes, here you are.','Thank you!','You are welcome.'],goal:'Ask for something politely.'},
 {em:'🍽️',title:'At home',scene:'Your friend is at your house. Offer something to eat.',roles:'You and a friend.',phrases:['Are you hungry?','Would you like a sandwich?','Yes, please!','No, thank you.'],goal:'Offer food and answer politely.'},
 {em:'📚',title:'In a bookshop',scene:'You are in a bookshop. Ask for a book.',roles:'You and a shop assistant.',phrases:['Hello! A book, please.','This one?','How much is it?','Here you are. Thank you!'],goal:'Buy something and use please/thank you.'},
 {em:'📞',title:'On the phone',scene:'Call your friend and invite them to play.',roles:'You and a friend.',phrases:['Hello! It is ...','Can you play?','Yes! See you at five!','Great! Bye!'],goal:'Invite a friend and say when.'},
 {em:'🎉',title:'At a friend’s house',scene:'You visit a friend. Talk about hobbies.',roles:'You and a friend.',phrases:['What do you like?','I like drawing. And you?','I like swimming.','Let’s play!'],goal:'Ask and talk about hobbies.'},
 {em:'👋',title:'Meeting someone new',scene:'You meet a new student. Say hello and introduce yourself.',roles:'You and a new friend.',phrases:['Hello! My name is ...','What’s your name?','Nice to meet you!','Where are you from?'],goal:'Introduce yourself and ask questions.'}
];
const BREAKS=[
 {em:'🧘',text:'Stretch like a cat. Reach up high!',t:30},
 {em:'🦁',text:'Roar like a lion 3 times. Roar!',t:15},
 {em:'⭐',text:'Jump 5 times. One, two, three, four, five!',t:20},
 {em:'🚀',text:'Touch your toes 5 times.',t:20},
 {em:'🎵',text:'Dance to a song! Move your body!',t:30},
 {em:'🐢',text:'Walk very slowly like a turtle.',t:20},
 {em:'🌬️',text:'Take 3 deep breaths. In ... out ...',t:20},
 {em:'🖐️',text:'Clap your hands 10 times. Fast!',t:15}
];

// ================= MORE DATA =================
const FOOD=[['🍎','apple','I like apples.'],['🍌','banana','A banana is yellow.'],['🍞','bread','We eat bread.'],['🥛','milk','I drink milk.'],['💧','water','Water is good.'],['🧃','juice','Orange juice is nice.'],['🧀','cheese','Cheese is yellow.'],['🍳','egg','An egg is white.'],['🍚','rice','I eat rice.'],['🍝','pasta','Pasta is long.'],['🍗','chicken','Chicken is meat.'],['🐟','fish','A fish can swim.'],['🥩','meat','Meat is food.'],['🥕','carrot','A carrot is orange.'],['🍊','orange','An orange is round.'],['🍰','cake','Cake is sweet.'],['🍐','pear','A pear is green.'],['🍇','grapes','Grapes are small.'],['🥣','soup','The soup is hot.'],['🥪','sandwich','The sandwich is tasty.'],['🍿','popcorn','Popcorn is salty.']];
const ANIMALS=[['🐱','cat','The cat is small.'],['🐶','dog','The dog can run.'],['🐦','bird','A bird can fly.'],['🐟','fish','A fish can swim.'],['🐰','rabbit','A rabbit has long ears.'],['🐴','horse','A horse is big.'],['🐄','cow','A cow gives milk.'],['🐑','sheep','A sheep is white.'],['🐷','pig','A pig is pink.'],['🦆','duck','A duck can swim.'],['🐭','mouse','A mouse is small.'],['🐘','elephant','An elephant is big.'],['🦁','lion','A lion is strong.'],['🐵','monkey','A monkey is funny.'],['🐯','tiger','A tiger is fast.'],['🐍','snake','A snake is long.'],['🦜','parrot','A parrot can talk.'],['🐹','hamster','The hamster is small.'],['🐢','turtle','The turtle is slow.'],['🐸','frog','The frog can jump.'],['🐼','panda','The panda is black and white.']];
const FAMILY=[['👩','mother','My mother is kind.'],['👨','father','My father is tall.'],['👧','sister','I have a sister.'],['👦','brother','My brother is funny.'],['👶','baby','The baby is small.'],['👵','grandmother','My grandmother is old.'],['👴','grandfather','My grandfather is strong.'],['🧑‍🤝‍🧑','friend','I have a good friend.'],['👦','boy','The boy is ten.'],['👧','girl','The girl is happy.'],['👨','man','The man is tall.'],['👩','woman','The woman is kind.'],['👩‍🦰','aunt','My aunt is nice.'],['👨‍🦱','uncle','My uncle is funny.'],['🧑‍🤝‍🧑','cousin','My cousin is ten.'],['👨‍👩‍👧','family','My family is big.'],['🧑','neighbour','My neighbour is kind.']];
const CLOTHES=[['👕','T-shirt','I wear a T-shirt.'],['👗','dress','The dress is pink.'],['👚','skirt','The skirt is blue.'],['👖','trousers','Trousers are long.'],['👟','shoes','My shoes are new.'],['🧦','socks','Socks are small.'],['🎩','hat','The hat is red.'],['🧥','coat','The coat is warm.'],['🧶','jumper','The jumper is soft.'],['🎒','bag','My bag is heavy.'],['👓','glasses','Glasses are on his face.'],['🧣','scarf','The scarf is long.'],['👟','trainers','My trainers are new.'],['🩳','shorts','Shorts are for summer.'],['🧢','cap','The cap is blue.'],['🩱','pyjamas','My pyjamas are soft.']];
const WEATHER=[['☀️','sunny','It is sunny.'],['🌧️','rainy','It is rainy.'],['☁️','cloudy','It is cloudy.'],['🌬️','windy','It is windy.'],['❄️','snowy','It is snowy.'],['🔥','hot','It is hot.'],['🥶','cold','It is cold.'],['🌤️','warm','It is warm.'],['🌸','spring','Spring is warm.'],['🏖️','summer','Summer is hot.'],['🍂','autumn','Autumn is cool.'],['⛄','winter','Winter is cold.'],['🌫️','foggy','It is foggy.'],['⛈️','stormy','It is stormy.'],['🧊','icy','The road is icy.']];
const TRANSPORT=[['🚗','car','I go by car.'],['🚌','bus','The bus is big.'],['🚆','train','The train is fast.'],['🚲','bike','I go by bike.'],['✈️','plane','The plane is fast.'],['🚢','ship','The ship is big.'],['🚕','taxi','The taxi is yellow.'],['🚋','tram','The tram is long.'],['🛴','scooter','The scooter is small.'],['🏍️','motorcycle','The motorcycle is fast.'],['🚶','walk','I walk to school.'],['🏃','run','I run fast.'],['🚁','helicopter','A helicopter can fly.'],['⛴️','ferry','The ferry is on the sea.'],['🛹','skateboard','I ride a skateboard.'],['🛶','boat','The boat is on the river.']];
const PLACES=[['🏫','school','I go to school.'],['🏠','house','I live in a house.'],['🌳','park','The park is nice.'],['🏪','shop','The shop is big.'],['🏥','hospital','The hospital is big.'],['📚','library','The library is quiet.'],['☕','café','The café is small.'],['🍽️','restaurant','The restaurant is nice.'],['🎬','cinema','The cinema is big.'],['🏛️','museum','The museum is old.'],['🚉','station','The station is busy.'],['🛝','playground','The playground is fun.'],['🛒','supermarket','The supermarket is big.'],['🦁','zoo','The zoo has animals.'],['🏦','bank','The bank is big.'],['⛪','church','The church is old.'],['🌉','bridge','The bridge is long.'],['🧺','market','The market is busy.']];
const FEELINGS=[['😊','happy','I am happy.'],['😢','sad','She is sad.'],['😴','tired','He is tired.'],['😠','angry','The man is angry.'],['😨','scared','The girl is scared.'],['😋','hungry','I am hungry.'],['🥤','thirsty','I am thirsty.'],['🥶','cold','I am cold.'],['🥵','hot','I am hot.'],['😲','surprised','She is surprised.'],['🤩','excited','I am excited.'],['🤒','sick','He is sick.'],['😑','bored','I am bored.'],['😟','nervous','She is nervous.'],['😌','proud','I am proud of you.'],['🤔','confused','I am confused.'],['😟','worried','He is worried.']];
const NUM=[['🔢','one','1'],['🔢','two','2'],['🔢','three','3'],['🔢','four','4'],['🔢','five','5'],['🔢','six','6'],['🔢','seven','7'],['🔢','eight','8'],['🔢','nine','9'],['🔢','ten','10']];
const DAYS=[['📅','Monday','day 1'],['📅','Tuesday','day 2'],['📅','Wednesday','day 3'],['📅','Thursday','day 4'],['📅','Friday','day 5'],['📅','Saturday','day 6'],['📅','Sunday','day 7']];
const COLORS=[['red','🔴'],['blue','🔵'],['green','🟢'],['yellow','🟡'],['pink','🩷'],['purple','🟣'],['orange','🟠'],['black','⚫'],['white','⚪'],['brown','🟤']];
const FOOD_Q=[{q:'I drink ___.',choices:['milk','bread','apple'],a:0},{q:'A ___ is yellow.',choices:['banana','bread','egg'],a:0},{q:'___ is sweet.',choices:['water','cake','cheese'],a:1},{q:'An ___ is white.',choices:['egg','cake','banana'],a:0},{q:'A ___ is long.',choices:['pasta','bread','egg'],a:0},{q:'___ is a drink.',choices:['rice','juice','chicken'],a:1},{q:'I eat ___ with rice.',choices:['chicken','cake','water'],a:0},{q:'An ___ is orange.',choices:['carrot','apple','bread'],a:0},{q:'___ is cold and white.',choices:['cheese','fish','milk'],a:2},{q:'A ___ is red.',choices:['banana','apple','orange'],a:1}];
const ANIMAL_Q=[{q:'A ___ can fly.',choices:['bird','fish','cat'],a:0},{q:'A ___ can swim.',choices:['fish','cat','bird'],a:0},{q:'A ___ has long ears.',choices:['rabbit','dog','cow'],a:0},{q:'A ___ gives milk.',choices:['cow','sheep','pig'],a:0},{q:'An ___ is big.',choices:['elephant','mouse','duck'],a:0},{q:'A ___ is small.',choices:['elephant','horse','mouse'],a:2},{q:'A ___ is strong.',choices:['lion','monkey','duck'],a:0},{q:'A ___ is fast.',choices:['tiger','rabbit','sheep'],a:0},{q:'A ___ says “quack”.',choices:['duck','bird','cat'],a:0},{q:'A ___ is pink.',choices:['cow','pig','sheep'],a:1}];
const FAMILY_Q=[{q:'My mother is a ___.',choices:['woman','girl','boy'],a:0},{q:'My father is a ___.',choices:['man','woman','boy'],a:0},{q:'My sister is a ___.',choices:['girl','boy','man'],a:0},{q:'My brother is a ___.',choices:['boy','girl','woman'],a:0},{q:'My grandmother is ___.',choices:['young','baby','old'],a:2},{q:'A ___ is very small.',choices:['baby','girl','man'],a:0},{q:'I have a good ___.',choices:['friend','mother','father'],a:0},{q:'My ___ is tall.',choices:['baby','father','sister'],a:1},{q:'My ___ is kind.',choices:['mother','brother','baby'],a:0},{q:'My uncle is a ___.',choices:['boy','girl','man'],a:2}];
const CLOTHES_Q=[{q:'You wear ___ on your feet.',choices:['shoes','hat','coat'],a:0},{q:'You wear a ___ on your head.',choices:['shoes','dress','hat'],a:2},{q:'A ___ is warm.',choices:['coat','skirt','T-shirt'],a:0},{q:'You wear ___ in the rain.',choices:['coat','shoes','hat'],a:0},{q:'A ___ is long and warm.',choices:['scarf','socks','bag'],a:0},{q:'You wear ___ on your legs.',choices:['trousers','shoes','hat'],a:0},{q:'A ___ is pink.',choices:['dress','coat','shoes'],a:0},{q:'You wear ___ on your feet.',choices:['dress','coat','socks'],a:2},{q:'A ___ is soft.',choices:['scarf','glasses','jumper'],a:2},{q:'A ___ is on his face.',choices:['glasses','hat','bag'],a:0}];
const WEATHER_Q=[{q:'It is ___. The sun is out.',choices:['sunny','rainy','cloudy'],a:0},{q:'It is ___. Take your umbrella.',choices:['rainy','windy','snowy'],a:0},{q:'It is ___. I am cold.',choices:['hot','warm','cold'],a:2},{q:'It is ___. I am hot.',choices:['hot','cold','warm'],a:0},{q:'___ is cold.',choices:['Summer','Spring','Winter'],a:2},{q:'___ is hot.',choices:['Summer','Winter','Autumn'],a:0},{q:'___ is warm.',choices:['Spring','Winter','Summer'],a:0},{q:'It is ___. I see clouds.',choices:['cloudy','sunny','rainy'],a:0},{q:'It is ___. The wind blows.',choices:['windy','sunny','snowy'],a:0},{q:'It is ___. I see snow.',choices:['snowy','cloudy','hot'],a:0}];
const TRANSPORT_Q=[{q:'I go to school by ___.',choices:['bus','car','plane'],a:0},{q:'A ___ is big and yellow.',choices:['bus','train','bike'],a:0},{q:'A ___ can fly.',choices:['plane','ship','car'],a:0},{q:'A ___ can swim in the sea.',choices:['ship','bus','bike'],a:0},{q:'A ___ is small and slow.',choices:['train','plane','bike'],a:2},{q:'A ___ is fast.',choices:['train','bike','scooter'],a:0},{q:'I ___ to school.',choices:['walk','bus','train'],a:0},{q:'A ___ is yellow.',choices:['bike','bus','taxi'],a:2},{q:'A ___ has two wheels.',choices:['car','bus','bike'],a:2},{q:'A ___ is long.',choices:['train','taxi','bike'],a:0}];
const PLACES_Q=[{q:'You go to ___ to learn.',choices:['school','zoo','café'],a:0},{q:'You go to the ___ to see animals.',choices:['zoo','park','library'],a:0},{q:'You go to the ___ to read books.',choices:['library','school','café'],a:0},{q:'You go to the ___ to see a doctor.',choices:['hospital','school','park'],a:0},{q:'You go to the ___ to eat.',choices:['museum','restaurant','cinema'],a:1},{q:'You go to the ___ to watch films.',choices:['cinema','museum','library'],a:0},{q:'You go to the ___ to buy food.',choices:['hospital','supermarket','school'],a:1},{q:'You go to the ___ to play.',choices:['playground','museum','station'],a:0},{q:'You go to the ___ to see old things.',choices:['park','café','museum'],a:2},{q:'You go to the ___ to drink coffee.',choices:['café','restaurant','school'],a:0}];
const FEELINGS_Q=[{q:'I am ___. I want to eat.',choices:['hungry','tired','happy'],a:0},{q:'I am ___. I want to drink.',choices:['thirsty','hungry','sad'],a:0},{q:'I am ___. I want to sleep.',choices:['tired','happy','angry'],a:0},{q:'She is ___. She is crying.',choices:['happy','sad','excited'],a:1},{q:'He is ___. He can’t go out.',choices:['sick','tired','hungry'],a:0},{q:'I am ___. Today is my birthday!',choices:['sad','angry','excited'],a:2},{q:'I am ___. I don’t like the dark.',choices:['scared','happy','sick'],a:0},{q:'She is ___. She is smiling.',choices:['angry','happy','sad'],a:1},{q:'I am ___. Open the window.',choices:['cold','hungry','hot'],a:2},{q:'I am ___. Close the window.',choices:['cold','hot','tired'],a:0}];
const NUM_Q=[{q:'one, two, ___',choices:['three','four','five'],a:0},{q:'three, four, ___',choices:['five','six','seven'],a:0},{q:'five, six, ___',choices:['seven','eight','nine'],a:0},{q:'seven, eight, ___',choices:['nine','ten','six'],a:0},{q:'nine, ___',choices:['ten','eight','seven'],a:0},{q:'Today is Monday. Tomorrow is ___.',choices:['Tuesday','Sunday','Friday'],a:0},{q:'After Wednesday is ___.',choices:['Tuesday','Thursday','Saturday'],a:1},{q:'___ is the first day.',choices:['Tuesday','Monday','Sunday'],a:1},{q:'Sunday is the ___ day.',choices:['first','seventh','last'],a:2},{q:'I am ___ years old.',choices:['nine','ten','eight'],a:1}];
const COLOR_Q=[{q:'The sun is ___.',choices:['yellow','red','blue'],a:0},{q:'The sky is ___.',choices:['blue','green','yellow'],a:0},{q:'Grass is ___.',choices:['green','blue','red'],a:0},{q:'Snow is ___.',choices:['white','black','brown'],a:0},{q:'A banana is ___.',choices:['yellow','green','purple'],a:0},{q:'An orange is ___.',choices:['pink','blue','orange'],a:2},{q:'Chocolate is ___.',choices:['brown','white','black'],a:0},{q:'A pink T-shirt is ___.',choices:['red','blue','pink'],a:2}];
const READ5_Q=[{q:'Where is Mia?',choices:['at school','at home','at the zoo'],a:0},{q:'What does she have to drink?',choices:['juice','water','milk'],a:2},{q:'The apple is ___.',choices:['red','green','blue'],a:0},{q:'Does she like milk?',choices:['yes','no'],a:1},{q:'What does Leo have?',choices:['pasta','a sandwich','an apple'],a:0}];
const READ6_Q=[{q:'What pet does Mia have?',choices:['a cat','a dog','a bird'],a:0},{q:'The cat is ___.',choices:['big and brown','small and black','long'],a:1},{q:'The cat likes to ___.',choices:['sleep and play','run and swim','eat and fly'],a:0},{q:'The dog is ___.',choices:['big and brown','small and black','white'],a:0},{q:'Can the dog run fast?',choices:['no','yes'],a:1}];
const REVIEW2_Q=[{q:'I like ___ (eat) apples.',choices:['eat','eating','eats'],a:1},{q:'The ___ is cold.',choices:['fridge','lamp','picture'],a:0},{q:'I go to school by ___.',choices:['car','plane','bus'],a:2},{q:'It is ___. I see snow.',choices:['snowy','windy','cloudy'],a:0},{q:'My sister is a ___.',choices:['girl','boy','man'],a:0},{q:'A ___ can fly.',choices:['bird','fish','cat'],a:0},{q:'I am ___. I want to drink.',choices:['thirsty','hungry','tired'],a:0},{q:'The park is a ___.',choices:['animal','food','place'],a:2}];
const QA_PAIRS=[['What’s your name?','My name is ...'],['How old are you?','I am ten.'],['What are you doing now?','I am reading.'],['What’s your hobby?','I like drawing.'],['Where do you live?','I live in a house.'],['How are you?','I am happy.']];
const ROUTINE=['I wake up','I brush my teeth','I have breakfast','I go to school','I do my homework','I go to bed'];
const TRUE_Q=[{q:'The sun is hot.',a:true},{q:'Ice cream is cold.',a:true},{q:'A mouse is bigger than an elephant.',a:false},{q:'We go to school in the morning.',a:true},{q:'The sofa is in the bathroom.',a:false},{q:'Monday is a day of the week.',a:true}];
const BANK_Q=[{q:'I ___ up at seven.',bank:['get','go','eat'],a:0},{q:'She ___ to school.',bank:['go','goes','going'],a:1},{q:'They are ___ TV.',bank:['watch','watches','watching'],a:2},{q:'I like ___ (swim).',bank:['swim','swims','swimming'],a:2},{q:'The elephant is ___.',bank:['small','big','short'],a:1},{q:'I live in Spain. I am ___.',bank:['Spain','Spanish','Spaniard'],a:1}];
const SPEAK_QS2=[{q:'What food do you like?',a:'I like pasta and apples.'},{q:'What’s your favourite animal?',a:'My favourite animal is the cat.'},{q:'Have you got a pet?',a:'Yes, I have got a cat.'},{q:'Who is in your family?',a:'My mother, my father and my sister.'},{q:'What are you wearing today?',a:'I am wearing a T-shirt and trousers.'},{q:'What’s the weather like today?',a:'It is sunny.'},{q:'How do you go to school?',a:'I go by bus.'},{q:'What is your favourite place?',a:'My favourite place is the park.'},{q:'How are you today?',a:'I am happy.'},{q:'What is your favourite season?',a:'My favourite season is summer.'},{q:'Can you swim?',a:'Yes, I can.'},{q:'What is your favourite food?',a:'My favourite food is pizza.'},{q:'What can you see in your town?',a:'I can see a park and a school.'},{q:'What do you do in the evening?',a:'I watch TV and read a book.'},{q:'What time do you go to bed?',a:'I go to bed at nine.'},{q:'What day is it today?',a:'It is Monday.'},{q:'What is your friend’s name?',a:'My friend’s name is Mia.'},{q:'What do you do at the weekend?',a:'I play with my friends.'},{q:'What is your favourite colour?',a:'My favourite colour is blue.'},{q:'What is your favourite hobby?',a:'I like drawing.'}];
const ROLEPLAYS2=[
 {em:'🍎',title:'At the supermarket',scene:'You are at the supermarket. Buy some food.',roles:'You and a shop assistant.',phrases:['Hello! An apple, please.','How much is it?','Here you are.','Thank you!'],goal:'Buy food and use please / thank you.'},
 {em:'🌳',title:'At the park',scene:'You meet a friend at the park. Play together.',roles:'You and a friend.',phrases:['Do you want to play?','Yes! Let’s run!','It is my turn.','This is fun!'],goal:'Invite a friend to play.'},
 {em:'👗',title:'Getting dressed',scene:'It is cold. You need warm clothes.',roles:'You and your mum.',phrases:['It is cold.','I want my coat.','Here you are.','Thank you, Mum!'],goal:'Ask for clothes you need.'},
 {em:'🩺',title:'At the doctor',scene:'You feel sick. Go to the doctor.',roles:'You and a doctor.',phrases:['Hello, doctor.','I feel sick.','Does it hurt?','Thank you, doctor.'],goal:'Say how you feel.'}
];
const BREAKS2=[{em:'🐘',text:'Swing your arms like an elephant trunk.',t:20},{em:'🦆',text:'Waddle like a duck 5 steps.',t:20},{em:'🌳',text:'Grow tall like a tree, then shake your leaves.',t:20},{em:'😴',text:'Pretend to sleep for 10 seconds. Shhh!',t:15},{em:'🤖',text:'Move like a slow robot.',t:20},{em:'🎈',text:'Bounce like a balloon.',t:20},{em:'🦘',text:'Hop like a kangaroo 5 times.',t:20},{em:'🧊',text:'Freeze like ice! Don’t move.',t:15}];
const BREAKS3=[{em:'🐦',text:'Flap your wings like a bird 5 times.',t:20},{em:'🐙',text:'Wiggle like an octopus. Wibble wobble!',t:20},{em:'🐒',text:'Jump like a monkey, then climb up!',t:20},{em:'🌬️',text:'Blow out 3 imaginary candles. Whoosh!',t:15},{em:'🏋️',text:'Lift heavy boxes with strong arms.',t:20},{em:'🦋',text:'Cup your hands and fly like a butterfly.',t:20},{em:'🎯',text:'Touch your nose, then your toes, fast!',t:20},{em:'😌',text:'Relax. Close your eyes. You did great!',t:20}];
const ALL_BREAKS=BREAKS.concat(BREAKS2,BREAKS3);
// ---------- alphabet & classroom ----------
const ALPHABET=[['A','apple','🍎'],['B','book','📖'],['C','cat','🐱'],['D','dog','🐶'],['E','egg','🍳'],['F','fish','🐟'],['G','girl','👧'],['H','hat','🎩'],['I','ice cream','🍦'],['J','juice','🧃'],['K','kite','🪁'],['L','lion','🦁'],['M','milk','🥛'],['N','nose','👃'],['O','orange','🍊'],['P','pencil','✏️'],['Q','queen','👸'],['R','rabbit','🐰'],['S','sun','☀️'],['T','tiger','🐯'],['U','umbrella','☂️'],['V','van','🚐'],['W','window','🪟'],['X','box','📦'],['Y','yoyo','🪀'],['Z','zebra','🦓']];
const ALPHABET_Q=[{q:'Apple starts with ___.',choices:['A','B','C'],a:0},{q:'Cat starts with ___.',choices:['C','D','B'],a:0},{q:'Dog starts with ___.',choices:['D','C','B'],a:0},{q:'Fish starts with ___.',choices:['F','G','H'],a:0},{q:'Kite starts with ___.',choices:['L','M','K'],a:2},{q:'Tiger starts with ___.',choices:['S','U','T'],a:2},{q:'___ is for orange.',choices:['O','P','Q'],a:0},{q:'Z is for ___.',choices:['zoo','zero','zebra'],a:2}];
const CLASSROOM=[['👋','Hello, teacher!'],['🌞','Good morning, class!'],['😊','How are you today?'],['🚪','Can I go out, please?'],['✏️','May I have a pencil, please?'],['🤔',"I don't understand."],['🔁','Can you repeat, please?'],['😅',"I'm sorry."],['🙏','Thank you very much!'],['😄',"You're welcome."],['👋','See you tomorrow!'],['🏅','Well done, everyone!'],['📖','Open your book, please.'],['👂','Listen and repeat.']];
const CLASSROOM_Q=[{q:"You don't understand. Say:",choices:["I don't understand.",'I am sorry.','Thank you!'],a:0},{q:'You want a pencil. Say:',choices:['May I have a pencil, please?','Good morning!','See you!'],a:0},{q:'You want to go out. Say:',choices:['Can I go out, please?','Well done!','Hello!'],a:0},{q:'You don\'t hear. Say:',choices:['Can you repeat, please?','Goodbye!','Thank you!'],a:0},{q:'You are late. Say:',choices:["I'm sorry.","You're welcome.",'See you!'],a:0},{q:'Someone helps you. Say:',choices:['Thank you very much!','I am sorry.','Good night!'],a:0},{q:'You finish school. Say:',choices:['See you tomorrow!','Good morning!','Hello!'],a:0},{q:'The class is very good. Say:',choices:['Well done, everyone!','Goodbye!','I am sad.'],a:0}];
const WORKSHEET_TOPICS={mixed:{label:'🎲 Mixed',pool:REVIEW_Q.concat(REVIEW2_Q)},grammar:{label:'✅ Grammar',pool:SIMPLE_Q.concat(CONT_Q)},food:{label:'🍎 Food',pool:FOOD_Q},animals:{label:'🐶 Animals',pool:ANIMAL_Q},family:{label:'👨‍👩‍👧 Family',pool:FAMILY_Q},clothes:{label:'👕 Clothes',pool:CLOTHES_Q},weather:{label:'🌦 Weather',pool:WEATHER_Q},transport:{label:'🚗 Transport',pool:TRANSPORT_Q},places:{label:'🏙 Town',pool:PLACES_Q},feelings:{label:'😊 Feelings',pool:FEELINGS_Q},numbers:{label:'🔢 Numbers',pool:NUM_Q},colours:{label:'🎨 Colours',pool:COLOR_Q},alphabet:{label:'🔤 Alphabet',pool:ALPHABET_Q},classroom:{label:'🏫 Classroom',pool:CLASSROOM_Q}};

// ---------- course modules: more topics ----------
const SUBJECTS=[['📚','English','I like English.'],['🔢','maths','Maths is fun.'],['🔬','science','Science is interesting.'],['🎨','art','I like art.'],['🎵','music','Music is nice.'],['🏃','PE','PE is my favourite.'],['📜','history','History is about the past.'],['🌍','geography','Geography is about the world.']];
const SPORTS=[['⚽','football','I play football.'],['🏊','swimming','I can swim.'],['🏀','basketball','I play basketball.'],['🎾','tennis','I can play tennis.'],['🏃','running','I like running.'],['🚴','cycling','I go cycling.'],['💃','dancing','I like dancing.'],['⛸️','skating','I can skate.']];
const MUSICART=[['🎹','piano','I play the piano.'],['🎸','guitar','I play the guitar.'],['🎤','singing','I like singing.'],['✏️','drawing','I like drawing.'],['🖌️','painting','I like painting.'],['🥁','drum','I play the drum.'],['🎻','violin','I play the violin.'],['🎭','acting','I like acting.']];
const TRAVEL=[['🏖️','holiday','I am on holiday.'],['🏝️','beach','I go to the beach.'],['🏨','hotel','The hotel is big.'],['🛂','passport','I have got a passport.'],['🎫','ticket','This is my ticket.'],['🧳','suitcase','My suitcase is heavy.'],['📷','camera','I have got a camera.'],['🗺️','map','This is a map.']];
const NATURE=[['🌳','tree','The tree is big.'],['🌸','flower','The flower is pink.'],['🏞️','river','The river is long.'],['⛰️','mountain','The mountain is high.'],['🌊','sea','The sea is blue.'],['☁️','sky','The sky is blue.'],['☀️','sun','The sun is hot.'],['🌧️','rain','The rain is wet.']];
const SHOPPING=[['🏪','shop','I go to the shop.'],['🛒','buy','I buy bread.'],['💰','sell','They sell food.'],['💵','money','I have got money.'],['🏷️','cheap','This is cheap.'],['💎','expensive','This is expensive.'],['🔖','price','What is the price?'],['🧺','market','The market is big.']];
const BODY=[['🗣️','head','My head is big.'],['🙆','shoulder','Touch your shoulder.'],['💪','arm','I have got two arms.'],['✋','hand','I have got two hands.'],['🦵','leg','I have got two legs.'],['🦶','foot','I have got two feet.'],['👁️','eye','I have got two eyes.'],['👂','ear','I have got two ears.'],['👃','nose','I have got a nose.'],['👄','mouth','I have got a mouth.']];
const FESTIVALS=[['🎂','birthday','Happy birthday!'],['🎉','party','I have a party.'],['🎁','present','I have got a present.'],['🍰','cake','The cake is sweet.'],['🎄','Christmas','Merry Christmas!'],['🎃','Halloween','Happy Halloween!'],['💌','card','I have got a card.'],['🎈','balloon','The balloon is red.']];
const TECHNOLOGY=[['📱','phone','I use a phone.'],['🖥️','computer','I use a computer.'],['📺','TV','I watch TV.'],['🎮','game','I play a game.'],['🌐','internet','I use the internet.'],['📷','photo','I take a photo.'],['🎬','video','I watch a video.'],['📟','tablet','I use a tablet.']];
const SUBJECTS_Q=[{q:'My favourite ___ is English.',choices:['subject','sport','food'],a:0},{q:'___ is about numbers.',choices:['Maths','Art','Music'],a:0},{q:'___ is about the past.',choices:['History','Science','PE'],a:0},{q:'I like ___. We draw and paint.',choices:['maths','art','history'],a:1},{q:'___ is about the world.',choices:['Geography','English','Music'],a:0},{q:'We run and play in ___.',choices:['Art','Science','PE'],a:2},{q:'___ is about animals and plants.',choices:['Science','Geography','English'],a:0},{q:'___ is my favourite subject.',choices:['Maths','PE','English'],a:2}];
const SPORTS_Q=[{q:'I play ___.',choices:['football','tennis','basketball'],a:0},{q:'I can ___.',choices:['swim','run','cycle'],a:0},{q:'___ is in the water.',choices:['Running','Cycling','Swimming'],a:2},{q:'I play ___.',choices:['tennis','football','basketball'],a:0},{q:'I like ___.',choices:['swimming','skating','dancing'],a:2},{q:'I can ___.',choices:['skate','swim','run'],a:0},{q:'___ is a team sport.',choices:['Tennis','Running','Basketball'],a:2},{q:'I go ___.',choices:['cycling','swimming','dancing'],a:0}];
const MUSICART_Q=[{q:'I play the ___.',choices:['piano','guitar','violin'],a:0},{q:'I like ___.',choices:['singing','painting','drawing'],a:2},{q:'I play the ___.',choices:['guitar','piano','drum'],a:0},{q:'I like ___.',choices:['drawing','acting','painting'],a:2},{q:'I like ___.',choices:['singing','painting','drawing'],a:0},{q:'I play the ___.',choices:['drum','violin','guitar'],a:0},{q:'I like ___.',choices:['acting','singing','drawing'],a:0},{q:'I play the ___.',choices:['piano','drum','violin'],a:2}];
const TRAVEL_Q=[{q:'I am on ___.',choices:['holiday','birthday','school'],a:0},{q:'I go to the ___.',choices:['shop','school','beach'],a:2},{q:'My ___ is heavy.',choices:['suitcase','ticket','map'],a:0},{q:'This is my ___.',choices:['ticket','camera','passport'],a:2},{q:'I have got a ___.',choices:['camera','suitcase','passport'],a:0},{q:'The ___ is big.',choices:['beach','map','hotel'],a:2},{q:'This is a ___.',choices:['map','ticket','camera'],a:0},{q:'I need a ___.',choices:['ticket','passport','suitcase'],a:0}];
const NATURE_Q=[{q:'The ___ is big.',choices:['tree','flower','river'],a:0},{q:'The ___ is pink.',choices:['tree','sea','flower'],a:2},{q:'The ___ is long.',choices:['river','mountain','sky'],a:0},{q:'The ___ is high.',choices:['mountain','river','rain'],a:0},{q:'The ___ is blue.',choices:['flower','tree','sea'],a:2},{q:'The ___ is blue.',choices:['sky','river','mountain'],a:0},{q:'The ___ is hot.',choices:['sun','rain','sea'],a:0},{q:'The ___ is wet.',choices:['sun','sky','rain'],a:2}];
const SHOPPING_Q=[{q:'I go to the ___.',choices:['shop','school','park'],a:0},{q:'I ___ bread.',choices:['sell','go','buy'],a:2},{q:'They ___ food.',choices:['sell','buy','go'],a:0},{q:'I have got ___.',choices:['money','shop','market'],a:0},{q:'This is ___.',choices:['expensive','big','cheap'],a:2},{q:'This is ___.',choices:['expensive','cheap','small'],a:0},{q:'What is the ___?',choices:['price','shop','money'],a:0},{q:'The ___ is big.',choices:['shop','price','market'],a:2}];
const BODY_Q=[{q:'Touch your ___.',choices:['head','hand','foot'],a:0},{q:'I have got two ___.',choices:['legs','hands','arms'],a:2},{q:'I have got two ___.',choices:['hands','arms','feet'],a:0},{q:'I have got two ___.',choices:['legs','arms','eyes'],a:0},{q:'I have got two ___.',choices:['ears','feet','eyes'],a:2},{q:'I have got two ___.',choices:['ears','eyes','hands'],a:0},{q:'I have got a ___.',choices:['nose','mouth','head'],a:0},{q:'I have got a ___.',choices:['nose','hand','mouth'],a:2}];
const FESTIVALS_Q=[{q:'Happy ___!',choices:['birthday','holiday','Christmas'],a:0},{q:'I have a ___.',choices:['present','cake','party'],a:2},{q:'I have got a ___.',choices:['present','party','card'],a:0},{q:'The ___ is sweet.',choices:['balloon','present','cake'],a:2},{q:'Merry ___!',choices:['Christmas','Halloween','birthday'],a:0},{q:'Happy ___!',choices:['Halloween','Christmas','birthday'],a:0},{q:'I have got a ___.',choices:['card','cake','present'],a:0},{q:'The ___ is red.',choices:['card','party','balloon'],a:2}];
const TECHNOLOGY_Q=[{q:'I use a ___.',choices:['phone','TV','game'],a:0},{q:'I use a ___.',choices:['phone','photo','computer'],a:2},{q:'I watch ___.',choices:['TV','video','game'],a:0},{q:'I play a ___.',choices:['game','phone','tablet'],a:0},{q:'I use the ___.',choices:['TV','video','internet'],a:2},{q:'I take a ___.',choices:['photo','game','computer'],a:0},{q:'I watch a ___.',choices:['video','photo','internet'],a:0},{q:'I use a ___.',choices:['phone','TV','tablet'],a:2}];
Object.assign(WORKSHEET_TOPICS,{subjects:{label:'🏫 Subjects',pool:SUBJECTS_Q},sports:{label:'⚽ Sports',pool:SPORTS_Q},musicart:{label:'🎵 Music & Art',pool:MUSICART_Q},travel:{label:'🧳 Travel',pool:TRAVEL_Q},nature:{label:'🌿 Nature',pool:NATURE_Q},shopping:{label:'💰 Shopping',pool:SHOPPING_Q},body:{label:'🧍 Body',pool:BODY_Q},festivals:{label:'🎉 Festivals',pool:FESTIVALS_Q},technology:{label:'💻 Technology',pool:TECHNOLOGY_Q}});
// ================= GRAMMAR LAB QUIZ POOLS =================
const G1_Q=[
 {q:'one book → two ___',choices:['book','books','bookes'],a:1},
 {q:'one box → two ___',choices:['boxes','boxs','box'],a:0},
 {q:'one baby → two ___',choices:['babies','babys','baby'],a:0},
 {q:'one man → two ___',choices:['mans','men','man'],a:1},
 {q:'one child → two ___',choices:['childs','children','child'],a:1},
 {q:'one foot → two ___',choices:['feet','foots','foot'],a:0},
 {q:'one watch → two ___',choices:['watches','watchs','watch'],a:0},
 {q:'one cat → two ___',choices:['cates','cat','cats'],a:2}];
const G2_Q=[
 {q:'___ apple 🍎',choices:['a','an','the'],a:1},
 {q:'___ book 📖',choices:['a','an','the'],a:0},
 {q:'___ egg 🥚',choices:['an','a','the'],a:0},
 {q:'___ cat 🐱',choices:['an','a','the'],a:1},
 {q:'___ orange 🍊',choices:['a','an','the'],a:1},
 {q:'I have ___ pen. 🖊',choices:['a','an'],a:0},
 {q:'She has ___ umbrella. ☂️',choices:['a','an'],a:1},
 {q:'___ sun is hot. ☀️',choices:['A','The','An'],a:1}];
const G3_Q=[
 {q:'___ a cat on the sofa.',choices:['There is','There are'],a:0},
 {q:'___ two dogs in the garden.',choices:['There is','There are'],a:1},
 {q:'___ a book on the desk.',choices:['There is','There are'],a:0},
 {q:'___ three apples.',choices:['There are','There is'],a:0},
 {q:'___ a lamp?',choices:['Are there','Is there'],a:1},
 {q:'___ any milk?',choices:['Is there','Are there'],a:0},
 {q:'There ___ a big tree.',choices:['are','is'],a:1},
 {q:'There ___ many stars.',choices:['are','is'],a:0}];
const G4_Q=[
 {q:'I ___ a bike.',choices:['have got','has got'],a:0},
 {q:'She ___ a cat.',choices:['have got','has got'],a:1},
 {q:'They ___ two dogs.',choices:['have got','has got'],a:0},
 {q:'He ___ a brother.',choices:['has got','have got'],a:0},
 {q:'___ you got a pen?',choices:['Have','Has'],a:0},
 {q:'___ she got a doll?',choices:['Have','Has'],a:1},
 {q:'I ___ got a sister.',choices:['has','have'],a:1},
 {q:'It ___ got four legs.',choices:['has','have'],a:0}];
const G5_Q=[
 {q:'I ___ swim. 🏊',choices:['can','cans','can to'],a:0},
 {q:'She ___ dance. 💃',choices:['cans','can','canning'],a:1},
 {q:'A fish ___ fly. 🐟',choices:['cannot','can','can to'],a:0},
 {q:'___ you run? 🏃',choices:['Do','Can','Is'],a:1},
 {q:'A bird ___ fly. 🦜',choices:['can','cannot','cans'],a:0},
 {q:'They ___ play football.',choices:['can','cans','canning'],a:0},
 {q:'He ___ fly. (no wings!) 🙅',choices:['can','cannot','cans'],a:1},
 {q:'I ___ ride a bike. 🚲',choices:['can to','can','cans'],a:1}];
const G6_Q=[
 {q:'This is ___ book. (I)',choices:['my','your','his'],a:0},
 {q:'___ name is Mia. (she)',choices:['His','Her','Your'],a:1},
 {q:'___ dog is big. (he)',choices:['His','Her','Your'],a:0},
 {q:'This is ___ pen. (you)',choices:['my','your','his'],a:1},
 {q:'___ house is new. (they)',choices:['His','Their','Her'],a:1},
 {q:'___ school is big. (we)',choices:['Our','Their','His'],a:0},
 {q:'The cat likes ___ food. (it)',choices:['their','its','her'],a:1},
 {q:'___ mum is kind. (I)',choices:['My','Your','His'],a:0}];
const G7_Q=[
 {q:'The cat is ___ the box. 📦',choices:['on','in','under'],a:1},
 {q:'The book is ___ the desk. 📖',choices:['on','in','under'],a:0},
 {q:'The ball is ___ the chair. ⚽',choices:['on','under','in'],a:1},
 {q:'The lamp is ___ the bed. 💡',choices:['in','next to','under'],a:1},
 {q:'The tree is ___ the house. 🌳',choices:['in','on','behind'],a:2},
 {q:'The dog is ___ the table. 🐶',choices:['under','on','in'],a:0},
 {q:'The picture is ___ the wall. 🖼️',choices:['on','in','under'],a:0},
 {q:'The car is ___ the garage. 🚗',choices:['on','in','under'],a:1}];
const G8_Q=[
 {q:'___ is your name? 👤',choices:['Where','What','Who'],a:1},
 {q:'___ do you live? 🏠',choices:['Where','What','Who'],a:0},
 {q:'___ is that boy? 👦',choices:['What','Who','Where'],a:1},
 {q:'___ is your birthday? 🎂',choices:['Where','When','Who'],a:1},
 {q:'___ are you sad? 😢',choices:['Why','What','How'],a:0},
 {q:'___ are you? I am fine. 😄',choices:['What','How','Who'],a:1},
 {q:'___ is this? It is a book. 📖',choices:['What','Who','Where'],a:0},
 {q:'___ old are you? 🔢',choices:['What','Who','How'],a:2}];
const G9_Q=[
 {q:'I like ___. 🏊',choices:['swim','swimming','to swim'],a:1},
 {q:'She loves ___. 🎨',choices:['draw','drawing','to draw'],a:1},
 {q:'He doesn’t like ___. 🍳',choices:['cooking','cook','to cook'],a:0},
 {q:'___ you like dancing? 💃',choices:['Does','Do','Are'],a:1},
 {q:'I like ___. ⚽',choices:['playing','play','to play'],a:0},
 {q:'She likes ___. 📖',choices:['reading','read','to read'],a:0},
 {q:'I don’t like ___. 🏃',choices:['run','running','to run'],a:1},
 {q:'They like ___. 🎤',choices:['sing','singing','to sing'],a:1}];
const G10_Q=[
 {q:'___ down, please. 🪑',choices:['Sit','Stand','Open'],a:0},
 {q:'___ to the teacher. 👂',choices:['Look','Listen','Open'],a:1},
 {q:'___ your book. 📖',choices:['Listen','Open','Sit'],a:1},
 {q:'Don’t ___ in the classroom. 🙅',choices:['run','sit','listen'],a:0},
 {q:'___ up! ⬆️',choices:['Sit','Stand','Listen'],a:1},
 {q:'Don’t ___. 🤫',choices:['sit','shout','open'],a:1},
 {q:'___ your eyes. 😴',choices:['Open','Close','Sit'],a:1},
 {q:'Please ___. ⏳',choices:['Run','Wait','Open'],a:1}];
// ================= NEW VOCAB TOPICS =================
const SHAPES=[['⭕','circle','A ball is a circle.'],['⬜','square','A tile is a square.'],['🔺','triangle','A slice is a triangle.'],['▭','rectangle','A door is a rectangle.'],['⭐','star','The star is yellow.'],['❤️','heart','The heart is pink.'],['🥚','oval','An egg is an oval.'],['🔷','diamond','The diamond is blue.']];
const SHAPES_Q=[{q:'A ball is a ___.',choices:['circle','square','triangle'],a:0},{q:'A ___ has three sides.',choices:['triangle','square','circle'],a:0},{q:'A door is a ___.',choices:['circle','heart','rectangle'],a:2},{q:'A ___ has four sides.',choices:['square','oval','star'],a:0},{q:'A star has ___ points.',choices:['five','three','two'],a:0},{q:'An egg is an ___.',choices:['oval','square','circle'],a:0},{q:'A heart is ___.',choices:['pink','blue','green'],a:0},{q:'A ___ has four equal sides.',choices:['diamond','circle','oval'],a:0}];
const JOBS=[['👩⚕️','doctor','The doctor helps sick people.'],['👩‍🏫','teacher','The teacher helps us learn.'],['👨‍🌾','farmer','The farmer grows food.'],['👮','police officer','The police officer keeps us safe.'],['👨‍🍳','chef','The chef cooks food.'],['🚒','firefighter','The firefighter puts out fires.'],['🚗','driver','The driver drives a bus.'],['👷','builder','The builder makes houses.']];
const JOBS_Q=[{q:'The ___ helps sick people.',choices:['doctor','driver','chef'],a:0},{q:'The ___ helps us learn.',choices:['teacher','farmer','builder'],a:0},{q:'The ___ grows food.',choices:['farmer','doctor','driver'],a:0},{q:'The ___ puts out fires.',choices:['chef','firefighter','teacher'],a:1},{q:'The ___ cooks food.',choices:['builder','chef','police officer'],a:1},{q:'The ___ keeps us safe.',choices:['farmer','police officer','chef'],a:1},{q:'The ___ drives a bus.',choices:['driver','doctor','farmer'],a:0},{q:'The ___ makes houses.',choices:['builder','chef','teacher'],a:0}];
const SCRAMBLE_WORDS=[{em:'🐱',w:'cat',hint:'Says meow.'},{em:'🌞',w:'sun',hint:'Up in the sky.'},{em:'🏠',w:'house',hint:'You live here.'},{em:'🍎',w:'apple',hint:'A red fruit.'},{em:'⚽',w:'ball',hint:'You kick it.'},{em:'🐶',w:'dog',hint:'Says woof.'},{em:'📖',w:'book',hint:'You read it.'},{em:'🌳',w:'tree',hint:'It is tall and green.'}];
const SPEAK_QS3=[{q:'What is your favourite shape?',a:'My favourite shape is a star.'},{q:'Who helps you at home?',a:'My mum and my dad help me.'},{q:'What does a doctor do?',a:'A doctor helps sick people.'},{q:'What can you do well?',a:'I can swim and draw.'},{q:'What is your favourite colour?',a:'My favourite colour is blue.'},{q:'What is your favourite food?',a:'My favourite food is pasta.'},{q:'Do you like swimming?',a:'Yes, I like swimming.'},{q:'What is the weather like today?',a:'It is sunny.'},{q:'Where do you live?',a:'I live in a house.'},{q:'How do you go to school?',a:'I go by bus.'},{q:'What is your favourite subject?',a:'My favourite subject is English.'},{q:'What do you do after school?',a:'I do my homework.'},{q:'What is in your room?',a:'There is a bed and a lamp.'},{q:'What is your favourite animal?',a:'My favourite animal is a cat.'},{q:'What did you do this morning?',a:'I woke up and had breakfast.'},{q:'What is your favourite place?',a:'My favourite place is the park.'},{q:'Do you have a pet?',a:'Yes, I have a dog.'},{q:'What is your name?',a:'My name is ...'},{q:'How many brothers have you got?',a:'I have got one brother.'},{q:'What do you like to eat for breakfast?',a:'I like bread and milk.'}];
const ROLEPLAYS3=[
 {em:'☕',title:'At the café',scene:'You go to a café. Order something to eat.',roles:'You and a waiter.',phrases:['Hello! I would like a juice, please.','How much is it?','Here you are.','Thank you!'],goal:'Order food politely.'},
 {em:'🧭',title:'Asking directions',scene:'You are lost. Ask where the park is.',roles:'You and a stranger.',phrases:['Excuse me, where is the park?','Go straight, then left.','It is next to the shop.','Thank you very much!'],goal:'Ask for and give directions.'},
 {em:'📚',title:'In the library',scene:'You want to borrow a book.',roles:'You and a librarian.',phrases:['Hello, I want a book, please.','Which one?','This one, please.','Can I borrow it? Yes!'],goal:'Borrow a book.'},
 {em:'🎂',title:'At a birthday party',scene:'A friend has a party. Say happy birthday.',roles:'You and a friend.',phrases:['Happy birthday!','Thank you!','Here is your present.','Wow, thank you!'],goal:'Celebrate and give a present.'}
];

// ---------- Toys & Play (new topic) ----------
const TOYS=[['🎈','balloon','The balloon is red.'],['🧸','teddy bear','My teddy bear is soft.'],['🎎','doll','The doll has a dress.'],['🚗','toy car','The toy car is fast.'],['🪁','kite','The kite flies high.'],['🧩','puzzle','The puzzle has many pieces.'],['🪆','blocks','I build with blocks.'],['🚂','train','The train goes on rails.'],['🪀','yoyo','I play with my yoyo.'],['🤖','robot','The robot can walk.'],['🎮','game','I play a game.'],['🎨','colouring book','I colour in my book.'],['🏀','ball','I bounce the ball.'],['🛝','slide','The slide is fun.'],['🎢','swing','I go high on the swing.'],['🦖','dinosaur toy','The dinosaur is green.']];
const TOYS_Q=[{q:'The ___ is red.',choices:['balloon','kite','doll'],a:0},{q:'My teddy bear is ___.',choices:['soft','fast','loud'],a:0},{q:'The ___ flies high in the sky.',choices:['train','kite','ball'],a:1},{q:'I build a tower with ___.',choices:['blocks','doll','yoyo'],a:0},{q:'The ___ goes on rails.',choices:['train','kite','robot'],a:0},{q:'The ___ can walk and talk.',choices:['robot','balloon','puzzle'],a:0},{q:'The ___ has many pieces.',choices:['puzzle','ball','slide'],a:0},{q:'I bounce the ___.',choices:['ball','kite','doll'],a:0},{q:'The ___ is on the playground.',choices:['slide','train','game'],a:0},{q:'I colour in my ___.',choices:['colouring book','yoyo','blocks'],a:0}];

// ---------- worksheet topics: Grammar Lab + new vocab ----------
Object.assign(WORKSHEET_TOPICS,{g1:{label:'🔢 Plural Nouns',pool:G1_Q},g2:{label:'🅰️ A / An / The',pool:G2_Q},g3:{label:'📍 There is / are',pool:G3_Q},g4:{label:'🎁 Have got',pool:G4_Q},g5:{label:"💪 Can / Can't",pool:G5_Q},g6:{label:'👉 Possessive',pool:G6_Q},g7:{label:'📍 Prepositions',pool:G7_Q},g8:{label:'❓ Wh- Questions',pool:G8_Q},g9:{label:'❤️ Like + -ing',pool:G9_Q},g10:{label:'👂 Imperatives',pool:G10_Q},shapes:{label:'🔷 Shapes',pool:SHAPES_Q},jobs:{label:'👷 Jobs',pool:JOBS_Q},toys:{label:'🎈 Toys & Play',pool:TOYS_Q}});

// ================= NEW SKILLS CONTENT =================

// ---------- Grammar Lab · This / These / That / Those ----------
const G11_Q=[
 {q:'___ is a cat. (here, near me) 🐱',choices:['This','These','Those'],a:0},
 {q:'___ are my books. (here, near me) 📚',choices:['That','These','This'],a:1},
 {q:'___ is a tree. (there, far away) 🌳',choices:['This','These','That'],a:2},
 {q:'___ are stars. (there, far away) ⭐',choices:['That','These','Those'],a:2},
 {q:'___ is my pencil. (in my hand) ✏️',choices:['This','Those','That'],a:0},
 {q:'___ are your socks. (on the floor, far) 🧦',choices:['This','These','Those'],a:2},
 {q:'___ is your chair? (over there) 🪑',choices:['This','These','That'],a:2},
 {q:'___ are my toys. (in the box, near me) 🎈',choices:['These','That','This'],a:0},
 {q:'Look at ___ birds! (in the sky, far) 🐦',choices:['This','These','Those'],a:2},
 {q:'___ is my new bag. (I am holding it) 🎒',choices:['That','This','Those'],a:1}
];

// ---------- Reading · 7. My Favourite Day ----------
const READ7_Q=[{q:'What day is Mia’s favourite day?',choices:['Saturday','Sunday','Monday'],a:0},{q:'What does she do in the morning?',choices:['plays games','has breakfast','watches TV'],a:1},{q:'Who does she go to the park with?',choices:['her dad','her mum','Leo'],a:1},{q:'What do they eat at the café?',choices:['cakes and juice','bread and milk','pizza'],a:0},{q:'What does she do in the evening?',choices:['watches TV','plays football','does homework'],a:2}];

// ---------- Speaking · Part 5 (20 more) ----------
const SPEAK_QS4=[{q:'What is your favourite toy?',a:'My favourite toy is my teddy bear.'},{q:'What can you do at the playground?',a:'I can swing and slide.'},{q:'Have you got many toys?',a:'Yes, I have got a lot of toys.'},{q:'What do you do at the weekend?',a:'I play with my toys and go to the park.'},{q:'What is your favourite animal at the zoo?',a:'My favourite animal is the panda.'},{q:'What is your favourite lesson at school?',a:'My favourite lesson is English.'},{q:'Who is your best friend?',a:'My best friend is Mia.'},{q:'What do you do in the evening?',a:'I watch TV and read a book.'},{q:'What is your favourite season?',a:'My favourite season is summer.'},{q:'How many people are in your family?',a:'There are four people in my family.'},{q:'Where do you put your toys?',a:'I put my toys in a box.'},{q:'What is your favourite game?',a:'My favourite game is word match.'},{q:'Are you good at drawing?',a:'Yes, I am good at drawing.'},{q:'What do you like to eat for breakfast?',a:'I like bread and milk.'},{q:'What do you wear in winter?',a:'I wear a coat, a scarf and gloves.'},{q:'Can you ride a bike?',a:'Yes, I can ride a bike.'},{q:'What is your favourite colour?',a:'My favourite colour is purple.'},{q:'Where do you live?',a:'I live in a house.'},{q:'What do you do after school?',a:'I do my homework and play.'},{q:'What makes you happy?',a:'Playing with my friends makes me happy.'}];

// ---------- Role Plays · set 4 ----------
const ROLEPLAYS4=[
 {em:'🧸',title:'At the toy shop',scene:'You are at a toy shop. You want to buy a present for a friend.',roles:'You and a shop assistant.',phrases:['Hello! I want a present, please.','What about this teddy bear?','How much is it?','Here you are. Thank you!'],goal:'Buy a present politely.'},
 {em:'🦁',title:'At the zoo',scene:'You are at the zoo. Talk about the animals you can see.',roles:'You and a friend.',phrases:['Look at the lion!','It is big and strong.','I like the pandas.','Let’s see the monkeys!'],goal:'Describe animals and share likes.'},
 {em:'🏫',title:'In the classroom',scene:'You are at school. Ask your friend for things you need.',roles:'You and a friend.',phrases:['Can I borrow a pencil, please?','Yes, here you are.','Thank you!','You are welcome.'],goal:'Ask for things politely.'},
 {em:'🌦️',title:'What’s the weather like?',scene:'You are at home. Talk about the weather and what to wear.',roles:'You and your mum.',phrases:['What’s the weather like today?','It is cold and windy.','I want my coat.','Good idea!'],goal:'Talk about weather and clothes.'}
];

// ---------- Memory match pairs (game 12) ----------
const MEMORY_PAIRS=[['🍎','apple'],['🐱','cat'],['🚗','car'],['📖','book'],['☀️','sun'],['🏠','house'],['🐶','dog'],['⚽','ball'],['🌳','tree'],['⭐','star'],['✏️','pencil'],['📺','TV']];

// worksheet: g11 defined above, so it is safe to reference it now
Object.assign(WORKSHEET_TOPICS,{g11:{label:'🖐️ This / These / That / Those',pool:G11_Q}});

// ================= A1 GRAMMAR COMPLETE (g12–g19) =================

// g12 · Adverbs of frequency
const G12_Q=[
 {q:'I ___ eat breakfast. (100%)',choices:['always','sometimes','never'],a:0},
 {q:'She ___ walks to school. (about 70%)',choices:['usually','never','sometimes'],a:0},
 {q:'We ___ watch TV in the morning. (0%)',choices:['always','never','usually'],a:1},
 {q:'He ___ plays football on Sundays. (50%)',choices:['always','never','sometimes'],a:2},
 {q:'They ___ get up late. (0%)',choices:['never','always','usually'],a:0},
 {q:'My mum ___ cooks dinner. (about 90%)',choices:['never','sometimes','always'],a:2},
 {q:'You ___ do your homework. (about 70%)',choices:['never','usually','sometimes'],a:1},
 {q:'It ___ rains here. (about 30%)',choices:['always','never','sometimes'],a:2}
];

// g13 · Present Simple questions (do/does)
const G13_Q=[
 {q:'___ she like pizza?',choices:['Does','Do','Is'],a:0},
 {q:'___ they play tennis?',choices:['Does','Do','Are'],a:1},
 {q:'___ you speak English?',choices:['Do','Does','Is'],a:0},
 {q:'___ he go to school by bus?',choices:['Do','Does','Are'],a:1},
 {q:'Where ___ you live?',choices:['does','do','is'],a:1},
 {q:'What ___ she do at the weekend?',choices:['do','does','is'],a:1},
 {q:'___ your mum cook well?',choices:['Does','Do','Is'],a:0},
 {q:'When ___ we have lunch?',choices:['do','does','are'],a:0}
];

// g14 · Prepositions of time (in / on / at)
const G14_Q=[
 {q:'I get up ___ seven o\'clock.',choices:['at','on','in'],a:0},
 {q:'We have English ___ Monday.',choices:['at','on','in'],a:1},
 {q:'She goes to bed ___ night.',choices:['at','on','in'],a:0},
 {q:'My birthday is ___ July.',choices:['at','on','in'],a:2},
 {q:'They play ___ the morning.',choices:['at','on','in'],a:2},
 {q:'School starts ___ eight o\'clock.',choices:['at','in','on'],a:0},
 {q:'I watch TV ___ the evening.',choices:['at','on','in'],a:2},
 {q:'Christmas is ___ December 25th.',choices:['at','on','in'],a:1}
];

// g15 · Comparatives
const G15_Q=[
 {q:'An elephant is ___ than a mouse.',choices:['bigger','smaller','taller'],a:0},
 {q:'A giraffe is ___ than a cat.',choices:['shorter','taller','bigger'],a:1},
 {q:'A cheetah is ___ than a turtle.',choices:['slower','faster','smaller'],a:1},
 {q:'My sister is ___ than me.',choices:['young','older','old'],a:1},
 {q:'This book is ___ than that one.',choices:['easier','easy','easiest'],a:0},
 {q:'Summer is ___ than winter.',choices:['colder','hotter','warmer'],a:1},
 {q:'A car is ___ than a bike.',choices:['slower','faster','smaller'],a:1},
 {q:'My dog is ___ than yours.',choices:['friendlier','friendly','friends'],a:0}
];

// g16 · Some / any
const G16_Q=[
 {q:'I have ___ apples.',choices:['some','any','a'],a:0},
 {q:'Do you have ___ milk?',choices:['some','any','an'],a:1},
 {q:'There aren\'t ___ chairs.',choices:['some','any','a'],a:1},
 {q:'She has ___ friends.',choices:['any','some','a'],a:1},
 {q:'We don\'t have ___ juice.',choices:['some','any','an'],a:1},
 {q:'Are there ___ eggs?',choices:['some','any','a'],a:1},
 {q:'I want ___ water, please.',choices:['some','any','an'],a:0},
 {q:'There is ___ milk in the fridge.',choices:['some','any','a'],a:0}
];

// g17 · Object pronouns
const G17_Q=[
 {q:'I like Mia. I like ___.',choices:['she','her','him'],a:1},
 {q:'Look at Tom! Look at ___.',choices:['he','him','his'],a:1},
 {q:'We see you. We see ___.',choices:['us','you','them'],a:1},
 {q:'She helps me. She helps ___.',choices:['I','me','my'],a:1},
 {q:'They call us. They call ___.',choices:['we','us','our'],a:1},
 {q:'I love my parents. I love ___.',choices:['they','their','them'],a:2},
 {q:'Can you help ___? (we)',choices:['us','we','our'],a:0},
 {q:'He talks to ___. (she)',choices:['she','her','hers'],a:1}
];

// g18 · Possessive 's
const G18_Q=[
 {q:'This is ___ bag. (Mia)',choices:['Mias','Mia\'s','Mia'],a:1},
 {q:'That is ___ bicycle. (Tom)',choices:['Toms','Toms\'','Tom\'s'],a:2},
 {q:'My ___ name is Lucy. (sister)',choices:['sister\'s','sisters','sister'],a:0},
 {q:'The ___ toy is on the floor. (cat)',choices:['cats','cat\'s','cat'],a:1},
 {q:'Today is ___ birthday. (Dad)',choices:['Dads','Dad\'s','Dad'],a:1},
 {q:'My ___ room is big. (brother)',choices:['brothers','brother','brother\'s'],a:2},
 {q:'It is ___ book. (the teacher)',choices:['teacher\'s','teachers','teacher'],a:0},
 {q:'This is ___ pen. (Anna)',choices:['Annas','Anna\'s','Anna'],a:1}
];

// g19 · Conjunctions and / but / or
const G19_Q=[
 {q:'I like cats ___ dogs.',choices:['but','and','or'],a:1},
 {q:'She is small ___ fast.',choices:['but','and','or'],a:0},
 {q:'Do you want tea ___ coffee?',choices:['and','or','but'],a:1},
 {q:'He is tired ___ happy.',choices:['but','and','or'],a:0},
 {q:'We have a cat ___ a dog.',choices:['or','but','and'],a:2},
 {q:'It is cold ___ sunny.',choices:['but','and','or'],a:0},
 {q:'Would you like an apple ___ a banana?',choices:['and','but','or'],a:2},
 {q:'My dad cooks ___ my mum cleans.',choices:['and','or','but'],a:0}
];

// ================= NEW A1 VOCAB TOPICS =================

// Months of the year
const MONTHS=[['❄️','January','January is cold.'],['❄️','February','February has 28 days.'],['🌸','March','March is windy.'],['🌸','April','April showers bring May flowers.'],['🌷','May','May is warm.'],['☀️','June','June starts summer.'],['☀️','July','July is very hot.'],['☀️','August','We go on holiday in August.'],['🍂','September','School starts in September.'],['🍂','October','October has Halloween.'],['🍂','November','November is foggy.'],['⛄','December','December has Christmas.']];
const MONTHS_Q=[{q:'The first month is ___.',choices:['January','February','March'],a:0},{q:'___ has 28 days.',choices:['February','March','May'],a:0},{q:'School starts in ___.',choices:['September','July','August'],a:0},{q:'Halloween is in ___.',choices:['October','November','December'],a:0},{q:'We go on holiday in ___.',choices:['August','September','January'],a:0},{q:'Christmas is in ___.',choices:['December','October','November'],a:0},{q:'The last month is ___.',choices:['December','November','October'],a:0},{q:'Summer starts in ___.',choices:['June','March','May'],a:0}];

// Parts of the day & time words
const TIMES=[['🌅','morning','In the morning I get up.'],['☀️','afternoon','In the afternoon I have lunch.'],['🌇','evening','In the evening I have dinner.'],['🌙','night','At night I sleep.'],['🕛','noon','At noon it is 12 o\'clock.'],['🕧','midnight','At midnight everyone sleeps.'],['📆','today','Today is Monday.'],['➡️','tomorrow','Tomorrow is Tuesday.'],['⬅️','yesterday','Yesterday was Sunday.'],['📅','week','A week has seven days.'],['🗓️','month','A month has about 30 days.'],['📆','year','A year has 12 months.']];
const TIMES_Q=[{q:'I get up in the ___.',choices:['morning','night','midnight'],a:0},{q:'I have dinner in the ___.',choices:['evening','morning','noon'],a:0},{q:'At ___ I sleep.',choices:['night','afternoon','noon'],a:0},{q:'Today is Monday. ___ is Tuesday.',choices:['Tomorrow','Yesterday','Today'],a:0},{q:'A week has seven ___.',choices:['days','months','years'],a:0},{q:'A year has 12 ___.',choices:['months','days','weeks'],a:0},{q:'___ is 12 o\'clock.',choices:['Noon','Midnight','Morning'],a:0},{q:'Yesterday was Sunday. Today is ___.',choices:['Monday','Tuesday','Saturday'],a:0}];

// Rooms in the house
const ROOMS=[['🍳','kitchen','Mum cooks in the kitchen.'],['🛏️','bedroom','I sleep in my bedroom.'],['🛁','bathroom','I wash in the bathroom.'],['🛋️','living room','We watch TV in the living room.'],['🍽️','dining room','We eat in the dining room.'],['🌳','garden','We play in the garden.'],['🚗','garage','Dad parks the car in the garage.'],['🚪','hall','The door is in the hall.'],['🏙️','balcony','The balcony is high.'],['🪜','stairs','The stairs go up.']];
const ROOMS_Q=[{q:'Mum cooks in the ___.',choices:['kitchen','bedroom','garage'],a:0},{q:'I sleep in my ___.',choices:['bedroom','bathroom','hall'],a:0},{q:'We eat in the ___.',choices:['dining room','garden','stairs'],a:0},{q:'We watch TV in the ___.',choices:['living room','toilet','balcony'],a:0},{q:'We play in the ___.',choices:['garden','bathroom','hall'],a:0},{q:'Dad parks the car in the ___.',choices:['garage','kitchen','bedroom'],a:0},{q:'I wash in the ___.',choices:['bathroom','dining room','garden'],a:0},{q:'The balcony is ___.',choices:['high','small','cold'],a:0}];

// More action verbs
const VERBS=[['✍️','write','I write in my notebook.'],['🎨','draw','She draws a cat.'],['🖌️','paint','They paint a picture.'],['🦘','jump','The frog can jump.'],['🧗','climb','He climbs the tree.'],['🚪','open','Open the door, please.'],['🚪','close','Close the window.'],['🎁','give','I give a present.'],['🙌','take','Take your book.'],['📦','put','Put your bag here.'],['👀','look','Look at the board.'],['🪑','sit','Sit down, please.'],['🧍','stand','Stand up!'],['👏','clap','Clap your hands.'],['😊','smile','She smiles at me.'],['😂','laugh','The clown makes us laugh.']];
const VERBS_Q=[{q:'I ___ in my notebook.',choices:['write','jump','sleep'],a:0},{q:'She ___ a cat.',choices:['draws','writes','closes'],a:0},{q:'Please ___ the door.',choices:['open','sit','laugh'],a:0},{q:'I ___ a present to my friend.',choices:['give','take','put'],a:0},{q:'___ your bag here.',choices:['Put','Laugh','Climb'],a:0},{q:'Look ___ the board!',choices:['at','on','in'],a:0},{q:'Stand ___!',choices:['up','down','out'],a:0},{q:'The clown makes us ___.',choices:['laugh','cry','sleep'],a:0}];

// ================= WRITING PROMPTS =================
const WRITING_PROMPTS=[
 {icon:'🌞',title:'My day',starters:['I get up at …','I have breakfast at …','I go to school at …','In the evening I …'],hint:'Write 4 sentences about your day.'},
 {icon:'🐱',title:'My pet',starters:['I have got a …','It is …','It likes to …','I love my pet because …'],hint:'Write about your pet or a pet you want.'},
 {icon:'🏡',title:'My house',starters:['I live in a …','My house has …','My favourite room is …','In my room there is …'],hint:'Describe your house and favourite room.'},
 {icon:'🍔',title:'My favourite food',starters:['My favourite food is …','I like … because …','I eat … for breakfast.','I drink …'],hint:'Write about what you like to eat and drink.'},
 {icon:'🎈',title:'My toys',starters:['I have got …','My favourite toy is …','It is …','I play with it when …'],hint:'Describe your favourite toy.'},
 {icon:'☀️',title:'My weekend',starters:['At the weekend I …','I go to …','I play …','I feel …'],hint:'Write what you do at the weekend.'}
];

// ================= WORKSHEET POOLS (all defined above) =================
Object.assign(WORKSHEET_TOPICS,{g12:{label:'🔁 Adverbs of Frequency',pool:G12_Q},g13:{label:'❓ Present Simple Questions',pool:G13_Q},g14:{label:'🕐 Prepositions of Time',pool:G14_Q},g15:{label:'📏 Comparatives',pool:G15_Q},g16:{label:'🧺 Some / Any',pool:G16_Q},g17:{label:'🙋 Object Pronouns',pool:G17_Q},g18:{label:"👤 Possessive 's",pool:G18_Q},g19:{label:'🔗 And / But / Or',pool:G19_Q},verbs:{label:'🏃 Action Verbs',pool:VERBS_Q},rooms:{label:'🚪 Rooms',pool:ROOMS_Q},months:{label:'🗓️ Months',pool:MONTHS_Q},times:{label:'🕐 Time Words',pool:TIMES_Q}});

// ================= DICTATION (listen & spell) =================
const DICTATE=['apple','school','window','teacher','banana','garden','kitchen','morning','friend','pencil'];
// ================= A1 PAST SIMPLE =================
const PAST_VERBS=[['🎮','played','I played football yesterday.'],['🎬','watched','We watched a film.'],['🍽️','cooked','Mum cooked dinner.'],['🚶','walked','I walked to school.'],['📚','studied','She studied English.'],['😴','slept','He slept well.'],['🧹','cleaned','I cleaned my room.'],['🎤','sang','We sang a song.'],['🏊','swam','They swam in the pool.'],['🎁','gave','Dad gave me a book.']];
const PAST_Q=[
 {q:'Yesterday I ___ football.',choices:['play','played','plays'],a:1},
 {q:'She ___ TV last night.',choices:['watch','watches','watched'],a:2},
 {q:'We ___ to the park yesterday.',choices:['walk','walked','walks'],a:1},
 {q:'He ___ his homework yesterday.',choices:['do','did','does'],a:1},
 {q:'Mum ___ dinner yesterday.',choices:['cook','cooked','cooks'],a:1},
 {q:'They ___ a song at the party.',choices:['sing','sang','sung'],a:1},
 {q:'I ___ a book last week.',choices:['read','reads','readed'],a:0},
 {q:'You ___ English yesterday.',choices:['study','studied','studies'],a:1},
 {q:'We ___ in the sea last summer.',choices:['swim','swam','swimmed'],a:1},
 {q:'Dad ___ me a present.',choices:['give','gave','gived'],a:1}
];
const PAST_BE_Q=[
 {q:'I ___ at home yesterday.',choices:['was','were','am'],a:0},
 {q:'She ___ happy yesterday.',choices:['was','were','is'],a:0},
 {q:'They ___ at school yesterday.',choices:['was','were','are'],a:1},
 {q:'We ___ tired after the game.',choices:['was','were','are'],a:1},
 {q:'He ___ at the park.',choices:['was','were','is'],a:0},
 {q:'You ___ late yesterday.',choices:['was','were','are'],a:1},
 {q:'The cat ___ on the sofa.',choices:['was','were','is'],a:0},
 {q:'My friends ___ at my house.',choices:['was','were','are'],a:1}
];

// ================= A1 SUPERLATIVES (g20) =================
const G20_Q=[
 {q:'The elephant is the ___ animal in the zoo.',choices:['bigger','biggest','big'],a:1},
 {q:'A giraffe is the ___ animal.',choices:['taller','tallest','tall'],a:1},
 {q:'A cheetah is the ___ runner.',choices:['faster','fastest','fast'],a:1},
 {q:'This is the ___ book in the library.',choices:['easier','easiest','easy'],a:1},
 {q:'Summer is the ___ season.',choices:['hotter','hottest','hot'],a:1},
 {q:'My sister is the ___ in the family.',choices:['younger','youngest','young'],a:1},
 {q:'This is the ___ day of my life!',choices:['better','best','good'],a:1},
 {q:'The blue whale is the ___ animal in the world.',choices:['bigger','biggest','big'],a:1}
];

// ================= A1 GOING TO (g21) =================
const G21_Q=[
 {q:'I ___ going to play football.',choices:['am','is','are'],a:0},
 {q:'She ___ going to read a book.',choices:['am','is','are'],a:1},
 {q:'They ___ going to watch TV.',choices:['am','is','are'],a:2},
 {q:'We ___ going to have lunch.',choices:['am','is','are'],a:2},
 {q:'He ___ going to swim.',choices:['am','is','are'],a:1},
 {q:'I am going ___ visit my grandma.',choices:['to','for','at'],a:0},
 {q:'Are you going to ___ TV?',choices:['watch','watches','watching'],a:0},
 {q:'She is going to ___ a cake.',choices:['make','makes','making'],a:0}
];

// ================= A1 WHOSE (g22) =================
const G22_Q=[
 {q:'___ bag is this?',choices:['Who','Whose','What'],a:1},
 {q:'___ pencil is that?',choices:['Who','Whose','Where'],a:1},
 {q:'___ book is this? It is Mia\'s.',choices:['Whose','Who','Which'],a:0},
 {q:'___ toy is that? It is Tom\'s.',choices:['Whose','Who','What'],a:0},
 {q:'___ phone is this?',choices:['Who','Whose','When'],a:1},
 {q:'___ jacket is that?',choices:['Who','Whose','How'],a:1}
];

// ================= A1 HEALTH =================
const HEALTH=[['🤒','headache','I have a headache.'],['🤧','cold','I have a cold.'],['🤮','stomach ache','I have a stomach ache.'],['🤕','toothache','I have a toothache.'],['🤒','fever','I have a fever.'],['😷','cough','I have a cough.'],['🤒','sick','I am sick.'],['💊','medicine','Take some medicine.'],['🏥','doctor','Go to the doctor.'],['😴','rest','You need rest.']];
const HEALTH_Q=[
 {q:'I have a ___. My head hurts.',choices:['headache','cold','fever'],a:0},
 {q:'I have a ___. I am sneezing.',choices:['cold','toothache','cough'],a:0},
 {q:'I have a ___. My stomach hurts.',choices:['stomach ache','headache','fever'],a:0},
 {q:'I have a ___. My tooth hurts.',choices:['toothache','cold','headache'],a:0},
 {q:'I am ___. I need to stay in bed.',choices:['sick','happy','hungry'],a:0},
 {q:'You should see a ___.',choices:['doctor','teacher','friend'],a:0},
 {q:'Take some ___.',choices:['medicine','food','water'],a:0},
 {q:'You need ___.',choices:['rest','play','run'],a:0}
];

// ================= A1 ORDINAL NUMBERS =================
const ORDINALS=[['1️⃣','first','1st'],['2️⃣','second','2nd'],['3️⃣','third','3rd'],['4️⃣','fourth','4th'],['5️⃣','fifth','5th'],['6️⃣','sixth','6th'],['7️⃣','seventh','7th'],['8️⃣','eighth','8th'],['9️⃣','ninth','9th'],['🔟','tenth','10th'],['1️⃣1️⃣','eleventh','11th'],['1️⃣2️⃣','twelfth','12th']];
const ORDINALS_Q=[
 {q:'The first day of the week is ___.',choices:['first','second','third'],a:0},
 {q:'After first comes ___.',choices:['second','third','fourth'],a:0},
 {q:'The ___ day of January is New Year.',choices:['first','second','third'],a:0},
 {q:'1st = ___',choices:['first','one','won'],a:0},
 {q:'2nd = ___',choices:['second','two','twice'],a:0},
 {q:'3rd = ___',choices:['third','three','tree'],a:0},
 {q:'The ___ month is February.',choices:['first','second','third'],a:1},
 {q:'The ___ month is December.',choices:['tenth','eleventh','twelfth'],a:2}
];
Object.assign(WORKSHEET_TOPICS,{
 past:{label:'⏪ Past Simple',pool:PAST_Q.concat(PAST_BE_Q)},
 health:{label:'🤒 Health',pool:HEALTH_Q},
 ordinals:{label:'1️⃣ Ordinal Numbers',pool:ORDINALS_Q},
 g20:{label:'🏆 Superlatives',pool:G20_Q},
 g21:{label:'🚀 Going to',pool:G21_Q},
 g22:{label:'👜 Whose?',pool:G22_Q}
});
