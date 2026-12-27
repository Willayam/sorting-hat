export const houses = {
  gryffindor: {
    name: 'Gryffindor',
    banner: 0,
    color: '#b0172f',
    light: '#ff7953',
    metal: '#ffcf70',
    virtue: 'Mod & äventyr',
  },
  slytherin: {
    name: 'Slytherin',
    banner: 1,
    color: '#08755d',
    light: '#51ffba',
    metal: '#d4f6e5',
    virtue: 'Vilja & list',
  },
  hufflepuff: {
    name: 'Hufflepuff',
    banner: 2,
    color: '#c8870d',
    light: '#ffca32',
    metal: '#ffe6a1',
    virtue: 'Vänskap & trofasthet',
  },
  ravenclaw: {
    name: 'Ravenclaw',
    banner: 3,
    color: '#154397',
    light: '#62bdff',
    metal: '#ffcf8e',
    virtue: 'Visdom & fantasi',
  },
} as const
export type House = keyof typeof houses
export type Ending = { house: House; reason: string }
export type Choice = { label: string; icon: number; words: string[]; next: string | Ending }
export type Question = { spoken: string; prompt: string; choices: [Choice, Choice] }
const answer = (icon: number, label: string, words: string, next: string | Ending): Choice => ({
  label,
  icon,
  words: [label, ...words.split('|')],
  next,
})
const end = (house: House, reason: string): Ending => ({ house, reason })

// Each story reaches all four houses. Follow-ups speak back the previous answer.
export const starts = ['dragon', 'mirror', 'chest', 'attic', 'cloud', 'owl', 'snowman', 'paint']
export const questions: Record<string, Question> = {
  dragon: {
    spoken: 'Ett ägg spricker i din ficka. En liten drake! Vad lär du den först? Att flyga, eller att prata?',
    prompt: 'Vad lär du draken först?',
    choices: [
      answer(
        0,
        'Flyga',
        'flyger|flyg|flyga runt|flyga med den|flyga iväg|flygning|flygande|flygit|flyga högt|luften|vingar|vingarna|flaxa|sväva|flygger|flyga upp|flygga|fluga',
        'flight',
      ),
      answer(
        1,
        'Prata',
        'pratar|prat|tala|snacka|prata med mig|snackar|talar|säga hej|säger hej|pratande|pratade|pratat|säger saker|säga saker|röst|språk|prada|pratta|samtala|snack|kunna säga|kommunicera',
        'talk',
      ),
    ],
  },
  flight: {
    spoken: 'Flyga! Håll i dig! Siktar ni på berget där ingen har landat, eller vill ni vinna en tävling?',
    prompt: 'Vart flyger ni?',
    choices: [
      answer(
        2,
        'Till berget',
        'berg|berget|bergen|toppen|bergstoppen|landa|ingen landat|ingen har landat|bergstopp|högst upp|högsta toppen|ett berg|landar|klättra|klättrar|fjället|fjäll',
        end('gryffindor', 'Först på den där toppen! Sådant mod hör hemma i…'),
      ),
      answer(
        3,
        'Till tävlingen',
        'tävlingsbanan|tävlar|tävla|tävling|tävlingen|vinna|vinna tävlingen|vinner|pokalen|tävlingsbana|vinnare|vinsten|segra|race|rejs|tävlandet|tävlingar|tävlat|ta hem segern|full fart',
        end('slytherin', 'Du ser redan pokalen framför dig. Den där viljan känner jag igen!'),
      ),
    ],
  },
  talk: {
    spoken: 'Den pratar! Första ordet är… kaka. Vill du baka med den, eller lära dig drakspråk?',
    prompt: 'Vad gör ni nu?',
    choices: [
      answer(
        4,
        'Baka',
        'bakar|kaka|kakor|baka kakor|bakning|baka med den|baka en kaka|bullar|bullarna|kakorna|kakan|tårta|kanelbullar|kakdeg|baka ihop|bakverk|muffins',
        end('hufflepuff', 'En kaka till en ny vän. Spara en åt mig! Ditt hjärta hör hemma i…'),
      ),
      answer(
        5,
        'Drakspråk',
        'drakspråket|dragspråk|drak språk|språket|språk|prata drakspråk|prata med drakar|drakens språk|drakiska|drakska|drakarnas språk|språken|prata med den|prata med draken|förstå|förstår|vad draken säger|hur den pratar|lära mig prata|lära mig språket|lära mig drake|drakprat|drakens ord|prata som en drake|tala som en drake|snacka med draken|vad den säger|drakens sätt att prata',
        end('ravenclaw', 'Drakspråk! Till och med jag har bara lärt mig tre ord. Vilken nyfikenhet!'),
      ),
    ],
  },
  mirror: {
    spoken: 'En magisk spegel öppnar sig. Du kan kliva rakt in i den! Väljer du havet, eller skogen?',
    prompt: 'Vart går du genom spegeln?',
    choices: [
      answer(
        6,
        'Havet',
        'hav|havs|sjön|vattnet|vatten|oceanen|simma|bada|badar|badet|strand|stranden|vågor|vågorna|ocean|simma runt|simmar|dyka|dyker|havet såklart|havsbotten',
        'sea',
      ),
      answer(
        7,
        'Skogen',
        'skog|träden|träd|skogarna|skogs|skogsdungen|i naturen|bland träden|trädet|bland träd|granarna|djungeln|skogspromenad',
        'woods',
      ),
    ],
  },
  sea: {
    spoken: 'Havet! Det kittlar i brättet. Vill du dyka efter en skatt, eller bli kapten på ett skepp?',
    prompt: 'Vad lockar på havet?',
    choices: [
      answer(
        8,
        'Dyka',
        'dyker|dyk|dika|skatten|skatt|skatter|dyka efter en skatt|leta efter skatten|dyket|skattkista|skattkistan|guld|guldet|skattjakt|skattletare|simma ner|leta skatt|leta skatter|under vattnet|leta efter guld',
        'dive',
      ),
      answer(
        9,
        'Bli kapten',
        'kapten|kaptenen|skepp|skeppet|styra|båt|båten|segla|kaptén|sjökapten|piratkapten|pirat|styr|seglar|fartyget|fartyg|skeppare|köra båten|bestämma',
        end('slytherin', 'Kapten redan på första resan. Du vill bestämma din egen kurs!'),
      ),
    ],
  },
  dive: {
    spoken:
      'Du dyker ner. En bläckfisk vaktar skatten! Simmar du fram, eller försöker du lista ut vad den vaktar?',
    prompt: 'Hur tar du dig förbi bläckfisken?',
    choices: [
      answer(
        10,
        'Simma fram',
        'simma|simmar|fram|simmar fram|simmar dit|simma dit|gå fram|simmade|simma närmare|simtur|dyka fram|dyker fram|gå dit|hälsa på den|framåt|nära den',
        end('gryffindor', 'Rakt fram till åtta armar. Och jag som inte ens har en! Vilket mod!'),
      ),
      answer(
        11,
        'Lista ut det',
        'lista|listar|lista ut|listar ut|tänka|tänker|fundera|klura|vaktar|ta reda på|klurar|klura ut|funderar|tänka ut|undersöka|lösa|mysteriet|gåtan|räkna ut|vad det är|vad den har|veta vad|förstå|kolla vad',
        end('ravenclaw', 'Du ser en gåta där andra bara ser armar. Det krävs ett skarpt huvud för det!'),
      ),
    ],
  },
  woods: {
    spoken:
      'Djupt i skogen sitter en ensam jätte. Vill du bjuda den på picknick, eller fråga hur den blev så stor?',
    prompt: 'Vad vill du göra med jätten?',
    choices: [
      answer(
        12,
        'Picknick',
        'picknicken|pick nick|fick nick|picnick|piknik|picknicka|äta|bjuda|bjuder|fika|mat|fikar|fikakorg|picknickkorg|matsäck|maten|smörgås|mackor|picnic|picknik|piknick|pannkakor|äter|bjuda in|käka',
        end('hufflepuff', 'Ingen ska behöva äta ensam. Inte ens den som äter fjorton smörgåsar!'),
      ),
      answer(
        13,
        'Fråga',
        'frågar|fråga den|hur stor|hur den blev så stor|fråga jätten|veta|undrar|hur han blev|varför|blev stor|så stor|jättestor|växte|ta reda på|prata med|frågat|hur det gick till',
        end('ravenclaw', 'Du vill veta hur allting hänger ihop. Jag vet precis var du hör hemma!'),
      ),
    ],
  },
  chest: {
    spoken:
      'Under en lös golvplanka hittar du en kista. Vad tar du? En flygande kvast, eller en osynlighetsmantel?',
    prompt: 'Vad tar du ur kistan?',
    choices: [
      answer(
        14,
        'Kvasten',
        'kvast|en kvast|flygande kvast|flyga|flygande|kvastar|borsten|kvastskaft|kvastskaftet|sopkvast|sopkvasten|flygkvasten|flygkvast|flygande kvasten|flyger|kvasten som flyger|borste',
        'broom',
      ),
      answer(
        15,
        'Manteln',
        'mantel|osynlig|osynlighet|osynlighetsmantel|osynlighetsmanteln|osynliga|bli osynlig|mantlen|manteln som gör en osynlig|osynligt|osynligheten|osynlighets|osynlighetskappa|kappan|kappa|gömma mig|ingen kan se|inte synas|inte ser mig|försvinna',
        'cloak',
      ),
    ],
  },
  broom: {
    spoken:
      'På kvasten med dig! Ska du göra en loop inför hela skolan, eller ta med en kompis på en flygtur?',
    prompt: 'Vad gör du på kvasten?',
    choices: [
      answer(
        16,
        'En loop',
        'loop|loopen|lop|lup|lopp|en lop|en lup|göra en loop|volt|snurra|trick|loopa|loopar|looping|looparna|volta|volter|volten|snurr|snurrar|snurra runt|upp och ner|uppochner|konst|trix|bakåtvolt',
        end('gryffindor', 'Upp och ner inför hela skolan! Jag fick hålla i mig med varenda söm.'),
      ),
      answer(
        17,
        'Ta med en kompis',
        'vän|kompis|kompisen|ta med|en kompis|flygtur|tillsammans|vänner|bästis|bästisen|polare|kompisar|kompisarna|vännen|ta med mig|skjutsa|sällskap|vi två|flygturen|åka ihop|flyga ihop',
        end('hufflepuff', 'Du fick chansen att flyga och tänkte genast på en vän. Då så!'),
      ),
    ],
  },
  cloak: {
    spoken: 'Osynlig! Vart tog du vägen? Smyger du in i ett hemligt bibliotek, eller in i ett slott?',
    prompt: 'Vart smyger du osynlig?',
    choices: [
      answer(
        18,
        'Biblioteket',
        'bibliotek|böcker|hemligt bibliotek|hemliga biblioteket|bibblan|läsa|bok|boken|böckerna|biblioteken|läser|hemliga rummet|bokhyllorna',
        end('ravenclaw', 'Osynlig bland tusen hemliga böcker. Där skulle du kunna stanna i åratal!'),
      ),
      answer(
        19,
        'Slottet',
        'slott|borgen|kungens slott|palatset|borg|palats|kungaborgen|kungens|kungaslott|kungaslottet|slottets|slotten',
        'castle',
      ),
    ],
  },
  castle: {
    spoken:
      'Mitt i slottet ligger en krona. Sätter du den på huvudet, eller letar du efter den som tappat den?',
    prompt: 'Vad gör du med kronan?',
    choices: [
      answer(
        20,
        'Tar på den',
        'huvudet|sätter på|ta på den|sätter den|sätta på|sätta den|prova|provar|testar|på mig|på huvudet|behåller|ta kronan på mig|ta på mig|sätter kronan|sätta kronan|tar på mig|huvud|mitt huvud|bli kung|bli drottning|behålla|testa|ha på mig|bära den',
        end('slytherin', 'En krona ovanpå en hatt? Du siktar högt, min vän!'),
      ),
      answer(
        21,
        'Letar efter ägaren',
        'letar|leta|ägaren|lämna tillbaka|tillbaka|tappat|tappade|hitta|hittar|ger tillbaka|ägare|ägarna|den som äger|tillbaks|ge igen|lämna igen|lämna den|lämnar den|lämna in|vems|den till rätt|ge den till|tappat den|förlorat|letar upp|leta upp',
        end('hufflepuff', 'Du tänker på den som saknar sin krona. En sådan vän vill alla ha!'),
      ),
    ],
  },
  attic: {
    spoken:
      'Uppe på vinden viskar två saker ditt namn. En rostig nyckel och en klocka som går baklänges. Vilken tar du?',
    prompt: 'Vilken tar du med dig?',
    choices: [
      answer(
        22,
        'Nyckeln',
        'nyckel|nycklar|rostiga|rostig|nyckelen|lås upp|låsa upp|låser upp|öppna dörren|nycklarna|rostiga nyckeln',
        'key',
      ),
      answer(
        23,
        'Klockan',
        'klocka|klockor|baklänges|uret|tid|tiden|klockorna|tidtagare|fickuret|fickur|tickar|bakåt|går baklänges|tidsresa|vrida tillbaka',
        'time',
      ),
    ],
  },
  key: {
    spoken:
      'Nyckeln öppnar en dörr. Där står ett spöke och darrar! Går du först in i mörkret, eller håller du spöket i handen?',
    prompt: 'Hur hjälper du spöket?',
    choices: [
      answer(
        24,
        'Går först',
        'först|gå först|gå in|går in|mörkret|in i mörkret|gå före|går före|går jag först|visar vägen|visa vägen|först in|leder vägen|ensam|själv|före spöket|gå före det',
        end('gryffindor', 'Du vågar gå först när till och med ett spöke tvekar. Solklart!'),
      ),
      answer(
        25,
        'Håller handen',
        'hålla|håller|hand|handen|händerna|hålla handen|håller spöket|ta i hand|tar handen|hålla i handen|hand i hand|hålla om|tar i handen|tar i hand|spökets hand|ta med spöket|tillsammans|trösta|hjälpa spöket|hålla det sällskap',
        end('hufflepuff', 'Att hålla en iskall hand så att någon känner sig trygg. Det är äkta vänskap!'),
      ),
    ],
  },
  time: {
    spoken: 'Tick, tack… Med klockan kan du resa i tiden. Till dinosaurierna, eller till framtiden?',
    prompt: 'Vart reser du i tiden?',
    choices: [
      answer(
        26,
        'Dinosaurierna',
        'dinosaurie|dinosaurier|dinosaurerna|dinosaur|dinosauren|dinosar|dino|förr|dåtid|bakåt|dinos|dinosarna|dinosauriernas|dinosaurietiden|t rex|tyrannosaurus|bak i tiden|bakåt i tiden|tillbaka|tillbaks|dåtiden|förut|längesen|förr i tiden',
        end('ravenclaw', 'En upptäckare! Du vill se med egna ögon det som andra bara läst om.'),
      ),
      answer(
        27,
        'Framtiden',
        'framtid|framåt|senare|framtids|fram i tiden|framåt i tiden|om hundra år|om tusen år|om 100 år|när jag blir stor|längre fram|framtida|se vad som händer',
        'future',
      ),
    ],
  },
  future: {
    spoken:
      'Du ser dig själv i framtiden. Är du stadens nya ledare, eller har du uppfunnit en ny sorts magi?',
    prompt: 'Vad gör du i framtiden?',
    choices: [
      answer(
        28,
        'Leder staden',
        'leda|leder|stan|stad|staden|stadens|bestämma|styr|styra|chef|ledare|ledaren|borgmästare|borgmästaren|bestämmer|bestämt|kungen|kung|drottning|styra staden|president|chefen',
        end('slytherin', 'En hel stad följer dig. En född ledare. Det måste bli…'),
      ),
      answer(
        29,
        'Uppfinner magi',
        'uppfinna|uppfinner|uppfunnit|uppfinning|hitta på|hittar på|magi|magin|magisk|trolla|ny sorts magi|uppfinnare|uppfinningen|trollformel|trollformler|trolleri|trollkarl|trollstav|ny magi|magiska|magiskt|besvärjelse|skapa magi',
        end('ravenclaw', 'Magi som ingen har sett förut! Vilken fantasi jag har fått vila på.'),
      ),
    ],
  },
  cloud: {
    spoken: 'Ett litet moln har somnat på din kudde. Vad ska det regna när det vaknar? Godis eller stjärnor?',
    prompt: 'Vad ska det regna?',
    choices: [
      answer(
        32,
        'Godis',
        'godiset|karameller|godisregn|godisar|godisbitar|karamell|choklad|chokladen|lakrits|godisarna|geléhallon|klubbor|karamellerna|sötsaker|godisregnet|polkagrisar|godisbit|kolor|gottis',
        'sweets',
      ),
      answer(
        33,
        'Stjärnor',
        'stjärnorna|stjärna|stjärnan|stjärnfall|stjärnregn|stjärnorna faller|stjärnstoft|stjärnorna på himlen|lysande|stjärnorna regnar|stjärnorna från himlen',
        'stars',
      ),
    ],
  },
  sweets: {
    spoken: 'Aj! En kola i ögat! Öppnar du en egen godisaffär eller bjuder du alla på kalas?',
    prompt: 'Vad gör du med allt godis?',
    choices: [
      answer(
        34,
        'Öppnar en affär',
        'affär|affären|öppna|öppnar|butik|sälja|säljer|godisaffär|godisaffären|godisbutik|godisbutiken|godisstånd|butiken|godiskiosk|egen affär|tjäna pengar|sälja godis|försäljare|godisaffärn',
        end('slytherin', 'Du ser ett helt godisrike i en enda kola. Du kommer att gå långt!'),
      ),
      answer(
        35,
        'Bjuder på kalas',
        'kalas|kalaset|bjuder|bjuda|fest|festen|dela|delar|delar ut|ge bort|kalasa|bjuda in|ha fest|party|godiskalas|mina vänner|tillsammans|dela med mig',
        end('hufflepuff', 'Du har så mycket gott att välja på. Och så väljer du att dela med dig!'),
      ),
    ],
  },
  stars: {
    spoken: 'En stjärna vill hem igen. Följer du med i raketen eller visar du vägen med ett teleskop?',
    prompt: 'Hur hjälper du stjärnan hem?',
    choices: [
      answer(
        27,
        'Åker raket',
        'raket|raketen|rymdraket|rymden|åka|åker|flyger|flyga|följer|följa|åka med|åker med|följa med|rymdskepp|rymdskeppet|rymdraketen|raketer|flyga upp|åker upp|ut i rymden',
        end('gryffindor', 'Ända ut i rymden för en liten stjärnas skull. Jag tar av mig hatten!'),
      ),
      answer(
        36,
        'Tittar i teleskop',
        'teleskop|teleskopet|kikare|kikaren|visa|visar|titta i|tittar i|vägen|stjärnkikare|stjärnkikaren|visa vägen|visar vägen|peka|pekar|hjälpa den hitta|kika|kikar|titta genom|tittar genom|guida',
        end('ravenclaw', 'Bland miljarder stjärnor hittar du just den rätta vägen. Vilket skarpt öga!'),
      ),
    ],
  },
  owl: {
    spoken: 'Pst! En uggla har flyttat in i din väska. Ska den få bära brev eller lära sig ett trick?',
    prompt: 'Vad får ugglan göra?',
    choices: [
      answer(
        37,
        'Bära brev',
        'brev|brevet|post|posten|bära|bär|leverera|skicka|lämna brev|breven|brevduva|brevbärare|brevbäraren|skicka brev|skickar|levererar|lämna posten|dela ut|flyga med brev|postbud|brev till',
        'letter',
      ),
      answer(
        38,
        'Lära sig ett trick',
        'trick|tricket|trix|tricks|tricksa|konst|konster|trolla|konsten|konsterna|konststycke|göra trick|trolleri|trixet|trixa|trixar|tricken|tricksen|trollkonster|volter|volt|cirkuskonst',
        'trick',
      ),
    ],
  },
  letter: {
    spoken:
      'Finns det frimärken i rymden? Vem får ditt första brev? En vän som är ensam eller någon på en annan planet?',
    prompt: 'Vem skriver du till?',
    choices: [
      answer(
        17,
        'En vän',
        'vän|vännen|kompis|kompisen|ensam|ensamma|min vän|min kompis|bästis|bästisen|polare|kamrat|vänner|vännerna|kompisar|ensamme|ensam vän|klasskompis',
        end('hufflepuff', 'Tänk att ett så litet brev kan göra så stor skillnad för en vän.'),
      ),
      answer(
        39,
        'En utomjording',
        'utomjording|utomjordingen|planet|planeten|rymden|alien|mars|annan planet|rymdvarelse|utomjordingar|utomjordisk|rymdvarelsen|varelse|marsian|marsmänniska|i rymden|annan värld|på månen|planeter|utom jord',
        end('ravenclaw', 'Du vill veta vem som bor där ute. Berätta för mig så fort du får svar!'),
      ),
    ],
  },
  trick: {
    spoken: 'Ugglan putsar vingarna. Ska den flyga genom en ring av blixtar eller slå rekord i en labyrint?',
    prompt: 'Vilket trick väljer du?',
    choices: [
      answer(
        40,
        'Genom ringen',
        'ring|ringen|blixt|blixtar|blixtarna|åska|flyga|flyger|genomring|blixten|blixtringen|genom en ring|igenom ringen|ringen av blixtar|genom blixtarna|ringarna|åskan|blixtar och dunder',
        end('gryffindor', 'Rakt genom blixtarna! Jag ryser ända upp i spetsen. Vilket mod!'),
      ),
      answer(
        41,
        'Slå rekord',
        'rekord|rekordet|labyrint|labyrinten|slå|vinna|snabbast|labyrinter|tidsrekord|världsrekord|nytt rekord|labyrintens|banan|slår rekord|labyrinten snabbt|rekordtid',
        end('slytherin', 'Du har redan räknat ut en genväg. Tänk så långt man kan komma med lite list!'),
      ),
    ],
  },
  snowman: {
    spoken:
      'En snögubbe knackar på. Det är mitt i sommaren! Tar du med honom till Nordpolen eller bygger du en snömaskin?',
    prompt: 'Hur håller du snögubben kall?',
    choices: [
      answer(
        42,
        'Till Nordpolen',
        'nordpolen|nordpol|norr|polen|åka|åker|resa|reser|ta med|tar med|ta honom|norrut|polcirkeln|norra polen|nord polen|resa dit|flyga dit|ta med honom|tar honom|följa med|åka norrut',
        'pole',
      ),
      answer(
        43,
        'En snömaskin',
        'snömaskin|snömaskinen|snö maskin|maskin|maskinen|bygga|bygger|göra snö|snökanon|snökanonen|snöapparat|tillverka snö|skapa snö|bygga en|bygga den|fixar snö|fixa snö|gör snö|snö maskinen',
        'snow',
      ),
    ],
  },
  pole: {
    spoken: 'Mot Nordpolen! Någon måste läsa kartan och någon måste köra släden. Vad vill du göra?',
    prompt: 'Vad gör du på resan?',
    choices: [
      answer(
        30,
        'Läsa kartan',
        'karta|kartan|läsa|läser|visa vägen|kompassen|hitta vägen|kartor|navigera|navigerar|navigatör|kompass|vägvisare|visa vart|guiden',
        end('ravenclaw', 'Vind, snö och en karta upp och ner. Ändå hittar du rätt. Jag är imponerad!'),
      ),
      answer(
        44,
        'Köra släden',
        'släde|släden|köra|kör|köras|styra|styr|åka släde|åka|åker|slädet|slädarna|slädtur|slädan|köra den|köra själv|hålla i tömmarna|kusken|ratt|chaufför',
        end('slytherin', 'Du tar täten och visar vägen. Håll i dig, snögubben!'),
      ),
    ],
  },
  snow: {
    spoken:
      'Snö i juli! Snögubben jublar. Åker du skidor nerför den brantaste backen eller bjuder du alla på snöbollskrig?',
    prompt: 'Vad vill du göra i snön?',
    choices: [
      answer(
        45,
        'Åka skidor',
        'skidor|skida|skidbacken|skidorna|åka|åker|brantaste|backen|backe|slalom|skidåkning|skidåkare|skidbacke|utför|nedför|nerför|slalombacken|backen ner|branta|skidtur|åka ner',
        end('gryffindor', 'Jag vågar knappt titta ner. Och du vill åka en gång till!'),
      ),
      answer(
        17,
        'Snöbollskrig',
        'snöbollskriget|snöbollar|snöboll|snöbolls krig|krig|bjuda|bjuder|kompisar|kasta snö|kastar snö|kasta bollar|snöbollskastning|snöbollarna|snöbollsleken|kriga|snökrig|bollkrig|snöbolls',
        end('hufflepuff', 'Du gör plats för alla i ditt lag. Till och med en snögubbe utan ben!'),
      ),
    ],
  },
  paint: {
    spoken: 'Här är en penna. Allt du ritar blir verkligt! Vad ritar du först? En dörr eller ett monster?',
    prompt: 'Vad ritar du först?',
    choices: [
      answer(
        46,
        'En dörr',
        'dörr|dörren|port|porten|ingång|dörrar|dörrarna|dörröppning|dörrhandtag|hemlig ingång|öppning|öppna en dörr|portal|portalen|dörrn',
        'door',
      ),
      answer(
        47,
        'Ett monster',
        'monster|monstret|monsteret|odjur|odjuret|troll|monstren|monsterna|monstrena|monsterdjur|vidunder|läskig figur|besten|läskigt|läskiga|ett odjur|varelse',
        'monster',
      ),
    ],
  },
  door: {
    spoken: 'Dörren öppnas på glänt. Vill du kliva in i en okänd värld eller hälsa på någon du saknar?',
    prompt: 'Vart leder dörren?',
    choices: [
      answer(
        33,
        'En okänd värld',
        'okänd|okända|värld|världen|ny värld|annan värld|kliva|hemlig|upptäcka|utforska|äventyr|äventyret|nytt ställe|ny plats|nytt land|annat land|utforskar|gå igenom|kliver|går in|något nytt|någon annanstans|helt ny',
        'planet',
      ),
      answer(
        25,
        'Någon jag saknar',
        'saknar|saknat|hälsa|hälsar|hälsa på|kompis|vän|mormor|morfar|farmor|farfar|min mamma|min pappa|familj|familjen|hem|träffa|träffar|besöka|besöker|längtar efter|bästis|släkt|släkting|mamma|pappa|syster|bror|syskon|kompisen|vännen|tycker om|älskar|saknats',
        end('hufflepuff', 'Av alla platser i världen väljer du en människa. Det säger mig allt.'),
      ),
    ],
  },
  planet: {
    spoken:
      'God morgon, säger en sten. Frågar du hur den kan prata eller ber du den visa vägen till skatten?',
    prompt: 'Vad frågar du stenen?',
    choices: [
      answer(
        1,
        'Hur den pratar',
        'prata|pratar|kan prata|tala|talar|snacka|levande|pratande|snackar|röst|rösten|pratet|säga saker|pratar med|hur det går till|hur det är möjligt|språk|talande|talat|talet',
        end('ravenclaw', 'Det finns skatter och så finns det svar. För dig är ett svar värt mer än guld.'),
      ),
      answer(
        8,
        'Var skatten är',
        'skatt|skatten|skatter|skattkistan|väg|vägen|visa|visar|guld|guldet|skattkista|skattjakt|skattletare|skattens|rikedom|pengar|hitta skatten|var den finns|gömstället',
        end('slytherin', 'Du vet vad du vill och vem du ska fråga. Listigt!'),
      ),
    ],
  },
  monster: {
    spoken: 'Oj, så många tänder! Vill du rida på monstret eller träna det till att vakta ditt slott?',
    prompt: 'Vad gör du med monstret?',
    choices: [
      answer(
        16,
        'Rida på det',
        'rida|rider|riva på det|vrida på det|ridtur|ridning|ryggen|åka|sitta på|hoppa upp|rida på|rider på|åker|hoppar upp|sitter på|rida runt|på ryggen|ridturen|klättra upp|hoppa på|sitta på ryggen',
        end('gryffindor', 'De flesta skulle nog ha sprungit sin väg. Du frågar efter en sadel!'),
      ),
      answer(
        19,
        'Vakta slottet',
        'slott|slottet|vakta|vaktar|vakt|vaktmonster|träna|tränar|skydda|vakt åt|skyddar|beskydda|beskyddar|försvara|försvarar|vakten|hålla vakt|vakta min borg|borg|borgen|väktare|hålla utkik|vakthund|skydd|tränar den',
        end('slytherin', 'Hundra tänder på din sida. Det slottet tar sig ingen in i!'),
      ),
    ],
  },
}

export const finalQuestions = {
  heights: {
    spoken: 'Två elevhem lockar… Vad väljer du? Våga hoppa först, eller vinna tävlingen?',
    prompt: 'Vad väljer du?',
    choices: [
      answer(
        2,
        'Hoppa först',
        'hoppa|hoppar|hoppar först|våga|vågar|först|hoppa ner|hoppet|vågar hoppa|skutta|skuttar|ta språnget|kasta mig ut|hoppa ut|vågar först',
        'gryffindor',
      ),
      answer(
        3,
        'Vinna tävlingen',
        'vinna|vinner|tävla|tävling|tävlingen|pokalen|seger|tävlar|tävlingar|segra|segern|vinnare|vinsten|första pris|komma etta|bli bäst|vinna pris',
        'slytherin',
      ),
    ],
  },
  passage: {
    spoken: 'En sista gåta. En hemlig dörr! Går du först, eller tar du med en vän?',
    prompt: 'Hur går du in?',
    choices: [
      answer(
        24,
        'Går först',
        'gå först|först|själv|ensam|före|går in själv|själva|ensamt|på egen hand|gå i täten|leda vägen|visar vägen',
        'gryffindor',
      ),
      answer(
        17,
        'Tar med en vän',
        'vän|vännen|en vän|kompis|en kompis|tar med|ta med|tillsammans|bästis|bästisen|polare|vänner|kompisen|kompisar|sällskap|vi två|med någon|med mig någon|med en annan|gå ihop',
        'hufflepuff',
      ),
    ],
  },
  night: {
    spoken: 'En sista prövning. En ny stjärna tänds! Flyger du dit eller tittar du i ett teleskop?',
    prompt: 'Hur ser du stjärnan?',
    choices: [
      answer(
        0,
        'Flyger dit',
        'flyger|flyga|flyg|dit|flyga dit|åker|åka|flygtur|upp i luften|flygning|åka upp|resa dit|reser dit|på plats|rymdskepp|raket|rymden|närmare',
        'gryffindor',
      ),
      answer(
        36,
        'Tittar i teleskop',
        'teleskop|teleskopet|tittar|titta|kikar|kikare|kikaren|stjärnkikare|stjärnkikaren|kolla|kollar|kika|spana|ser genom|på avstånd|tittar på den|hemifrån',
        'ravenclaw',
      ),
    ],
  },
  captain: {
    spoken: 'Hmm… En sista sak. På ett magiskt skepp, vill du vara kapten eller läsa kartan?',
    prompt: 'Vem blir du på skeppet?',
    choices: [
      answer(
        9,
        'Vara kapten',
        'kapten|kaptenen|bli kapten|styra|bestämma|skeppare|skepparen|sjökapten|kaptén|styr|kör|köra|bestämmer|chef|segla|leda|ledare|befäl',
        'slytherin',
      ),
      answer(
        30,
        'Läsa kartan',
        'karta|kartan|läsa|läser|läser kartan|hitta vägen|kartor|kartläsare|kartläsaren|navigera|navigerar|visa vägen|visar vägen|navigatör|kompass|kompassen',
        'ravenclaw',
      ),
    ],
  },
  prize: {
    spoken: 'En sista fråga. En guldpokal eller en dag med din bästa vän? Vad väljer du?',
    prompt: 'Vad väljer du?',
    choices: [
      answer(
        3,
        'Guldpokalen',
        'guld|guldpokal|pokal|pokalen|vinna|priset|trofé|trofén|guldet|vinsten|vinner|guldmedalj|medaljen|första pris|ett pris|prispokal|guld pokalen',
        'slytherin',
      ),
      answer(
        17,
        'En dag med en vän',
        'dag|dagen|en dag|vän|bästa vän|min vän|vännen|kompis|kompisen|en kompis|bästis|bästisen|polare|vänner|kompisar|leka|hänga|vara med min|umgås|tillsammans|den jag gillar',
        'hufflepuff',
      ),
    ],
  },
  book: {
    spoken: 'Nu vet jag nästan… Vad gör du helst en ledig dag? Läser en ny bok eller ordnar en fest?',
    prompt: 'Vad gör du helst?',
    choices: [
      answer(
        18,
        'Läser en bok',
        'läser|läsa|bok|boken|böcker|en bok|läsa en bok|böckerna|läst|läsning|läskväll|saga|sagan|roman|bibliotek|biblioteket|böcker hela dagen|läsa lite',
        'ravenclaw',
      ),
      answer(
        35,
        'Ordnar en fest',
        'fest|festen|en fest|fäst|kalas|kalaset|ordnar|ordna|bjuder|party|partyt|festar|festa|bjuda|bjuder in|dansa|disco|disko|kompisar|kalasa|fixa fest',
        'hufflepuff',
      ),
    ],
  },
} satisfies Record<string, Question>

Object.assign(questions, finalQuestions)
export const discoveries: Record<string, Ending> = {
  dive: end('gryffindor', 'Rakt ner i djupet efter skatten! Det kallar jag mod.'),
  castle: end('slytherin', 'Du smyger in i slottet utan att någon ser dig. Listigt, mycket listigt!'),
  future: end('slytherin', 'Du reser till framtiden. Du vill ligga ett steg före alla andra!'),
  planet: end('ravenclaw', 'En helt okänd värld och du öppnar dörren på vid gavel. Vilken nyfikenhet!'),
}
export const turns = [
  'Aha… Jag börjar förstå. Men här finns mer att upptäcka!',
  'Det där ska jag komma ihåg. Nu till en annan tanke…',
  'Så intressant… Vänta! Jag ser något mer.',
]

export const intros = [
  'Hm… Här var det fullt av äventyr! Får jag kika lite närmare?',
  'Jaså, är det du! Jag undrade just när du skulle komma.',
  'Oj! Det kittlar när du tänker. Vi ska se vad vi hittar här.',
  'Så där, ja. Det tar en stund att släta ut tusen år av rynkor.',
  'Sch… Så många tankar i ett enda huvud. Var ska jag börja?',
  'En tanke bakom vänster öra. Vänta lite… där fick jag den!',
  'Hör ni det där? Så låter det när ett äventyr börjar.',
  'I går sa en stjärna att jag skulle få träffa dig. Den hade rätt!',
]
export const calls: Record<House, string> = {
  gryffindor: 'Gryffindor!',
  slytherin: 'Slytherin!',
  hufflepuff: 'Hufflepuff!',
  ravenclaw: 'Ravenclaw!',
}

export const lines: Record<string, string> = { ...calls }
for (const [id, clue] of Object.entries(discoveries)) lines['clue' + id] = clue.reason
turns.forEach((s, i) => {
  lines['turn' + i] = s
})
intros.forEach((s, i) => {
  lines['intro' + i] = s
})
for (const [id, q] of Object.entries(questions)) {
  lines[id] = q.spoken
  q.choices.forEach(({ next }, index) => {
    if (typeof next !== 'string') lines[id + index] = next.reason
  })
}
