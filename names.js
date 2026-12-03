/* Generatore di nomi e tratti per PNG */
'use strict';
var NAMES = (function () {
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const syl = (a, b, c) => cap(pick(a) + (c ? pick(c) : '') + pick(b));

  const P = {
    umano: {
      label: 'Umano (medievale italiano)',
      m: ['Aldo','Arrigo','Baldo','Bernardo','Corrado','Cosimo','Dante','Ettore','Fausto','Ferrante','Gualtiero','Guido','Jacopo','Lapo','Leonardo','Manfredi','Matteo','Nicolò','Orsino','Ottone','Piero','Raimondo','Rinaldo','Saverio','Sigismondo','Tancredi','Teobaldo','Ubaldo','Ugolino','Vittorio','Folco','Guglielmo','Brunetto','Cecco','Gherardo'],
      f: ['Adelaide','Agnese','Beatrice','Bianca','Brunilde','Caterina','Clarice','Costanza','Dianora','Elena','Emilia','Fiammetta','Gemma','Ginevra','Isotta','Lisabetta','Lucrezia','Matilde','Nives','Ottavia','Piccarda','Rosalba','Selvaggia','Teodora','Violante','Giovanna','Lapa','Sveva','Contessa','Tessa'],
      last: () => Math.random() < .5
        ? pick(['Monte','Val','Rocca','Torre','Ponte','Pietra','Castel','Fonte','Selva','Corvo','Malas','Ferra','Lanza','Brac']) + pick(['nera','bianca','forte','rossa','verde','alta','lunga','fredda','scura','antica','pina','guti','chena','cia'])
        : (Math.random() < .5 ? 'da ' : 'di ') + pick(['Carrara','Montecorvo','Pietrasanta','Valdarno','Sarzana','Lunigiana','Torrebianca','Fosdinovo','Castelnero','Roccalta','Ubertini','Malaspina'])
    },
    nordico: {
      label: 'Umano (nordico)',
      m: ['Bjorn','Ulfgar','Sigurd','Ragnar','Hakon','Torvald','Eirik','Gunnar','Halvar','Leif','Orm','Sten','Vidar','Arne','Knut','Hrolf','Ivar','Sven'],
      f: ['Astrid','Freydis','Sigrid','Ingrid','Hilda','Ragna','Solveig','Gudrun','Thyra','Ylva','Runa','Helga','Brynja','Dagny','Eira','Liv'],
      last: (g, first) => pick(['Bjorn','Hakon','Ulf','Gunnar','Eirik','Sigurd','Torvald','Orm']) + (g === 'f' ? 'sdottir' : 'sson')
    },
    elfo: {
      label: 'Elfo',
      m: () => syl(['Ae','Ara','Cael','Elo','Fae','Gala','Ila','Quel','Rho','Sae','Tha','Vae','Ery','Sil','Thal','Lue','Ada','Ivel'], ['ndil','rion','thas','las','nor','vyr','dan','ril','andor','ion','el','ros'], ['','la','ri','the','va','lo','di','ra']),
      f: () => syl(['Ae','Ara','Bith','Ely','Fae','Ila','Lia','Mira','Nai','Sae','Tha','Vae','Yla','Shan','Kei','Quil'], ['wyn','lia','riel','thiel','nys','ra','sae','line','dria','ndra','lee','ara'], ['','la','ri','the','va','nae','lo','di']),
      last: () => pick(['Foglia','Stella','Luna','Rugiada','Vento','Argento','Alba','Ramo','Fronda','Brezza','Rosa','Neve']) + pick(['luna','canto','silente','lucente','fiorita','chiara','d\'autunno','d\'argento','sussurrata','alta'])
    },
    nano: {
      label: 'Nano',
      m: () => syl(['Bal','Bor','Dar','Dur','Gim','Har','Kil','Mor','Thor','Ulf','Brom','Gar','Rur','Tor','Vond','Eb','Fli','Thra'], ['in','ek','grim','dal','rak','dek','bur','gar','nar','rik','dain','ok']),
      f: () => syl(['Am','Bar','Dag','Eld','Gun','Hel','Kat','Ris','Tor','Vis','Il','Sann','Aud','Fal','Mard'], ['ber','dis','hild','run','na','wyn','dra','ja','ka','gret','lin']),
      last: () => pick(['Pietra','Ferro','Barba','Martello','Incudine','Roccia','Oro','Brace','Picco','Scudo','Ascia','Forgia']) + pick(['forte','nera','rossa','profonda','scura','antica','grigia','salda','d\'acciaio','ardente'])
    },
    halfling: {
      label: 'Halfling',
      m: () => syl(['Al','Cad','El','Gar','Lin','Mer','Os','Per','Ros','Wel','Mil','Bil','Tob','Fin','Pip'], ['ton','do','bo','rick','lo','dric','by','lin','go','wise']),
      f: () => syl(['An','Cal','Eli','Kith','Lav','Mer','Ned','Pae','Ver','Rosi','Mari','Lil','Sere','Bel'], ['dra','lie','ri','na','wen','goldi','sy','la','pa','lina']),
      last: () => pick(['Pane','Miele','Colle','Sotto','Buon','Tondo','Erba','Piede','Fieno','Mela','Torta','Cesto']) + pick(['dolce','verde','fronda','tasca','lieve','bosco','barile','fiore','lesto','cotto'])
    },
    gnomo: {
      label: 'Gnomo',
      m: () => syl(['Al','Bod','Bim','Dim','Fon','Frug','Gim','Glim','Jeb','Kel','Nam','Orr','Rond','Seeb','Wren','Zook','Fizz','Bink'], ['ston','ble','wick','dle','bo','kin','ten','nik','zle','pock','dock']),
      f: () => syl(['Bim','Car','Ella','Lil','Lor','Nis','Nyx','Ori','Roy','Tana','Wax','Zan','Fen','Pip'], ['pin','ywyn','li','ra','bella','ni','wink','sy','ka','tilla']),
      last: () => pick(['Ingranaggi','Mollafine','Scintillaviva','Fischiotondo','Bulloncini','Lentestorta','Ghiandabuffa','Svitamatti','Perninello','Rotellina','Sbuffavapore','Cricchetto','Lampolesto'])
    },
    orco: {
      label: 'Orco e mezzorco',
      m: () => cap(pick(['dench','feng','gell','henk','holg','imsh','keth','krusk','mhur','ront','shump','thokk','grum','uth','gor','brak','durz','mog','ugr','zarg']) + pick(['','ak','ug','ash','gor','nar','uk','','',''])),
      f: ['Baggi','Emen','Engong','Kansif','Myev','Neega','Ovak','Ownka','Shautha','Sutha','Vola','Volen','Yevelda','Grisha','Uzga','Murza','Ghora','Bashka'],
      last: () => 'del clan ' + pick(['Teschio Rotto','Zanna Nera','Mano Rossa','Occhio Spezzato','Lupo Grigio','Ascia Insanguinata','Fiamma Morente','Pugno di Ferro','Luna Sanguinante','Osso Spaccato'])
    },
    dragonide: {
      label: 'Dragonide',
      m: () => syl(['Ar','Bal','Bha','Don','Gha','Hes','Kri','Med','Nad','Pan','Pat','Rho','Sha','Tor','Vre','Zor'], ['jhan','asar','rash','aar','esh','kan','dar','nar','gar','inn','ax','thor']),
      f: () => syl(['Ak','Bir','Dai','Far','Har','Hav','Jhe','Kava','Kor','Mis','Nal','Per','Rai','Sor','Thav','Uad','Zof'], ['ra','el','ann','ideh','ilar','inn','inda','nnin','jit','ira','ith']),
      last: () => syl(['Kerr','Myas','Nemm','Pres','Thur','Verth','Daar','Kim','Lin','Ophi','Yar','Shes'], ['hylon','tan','onis','ijandar','nuroth','isathur','dendrian','batuul','xakas','jerit','tendel'])
    },
    tiefling: {
      label: 'Tiefling',
      m: () => Math.random() < .3 ? pick(VIRTUE) : syl(['Ak','Am','Bar','Dam','Ek','Ia','Kai','Leu','Mel','Mor','Pel','Ske','Ze','Mal','Bal'], ['menos','non','akas','akos','emon','ados','rion','cis','amon','os','ith','zar']),
      f: () => Math.random() < .3 ? pick(VIRTUE) : syl(['Ak','Bry','Cri','Dam','Ea','Kal','Le','Ma','Ne','Or','Phe','Ri','Ka','Lil'], ['ta','seis','ella','aia','llia','ira','rissa','ma','ianne','lith','isa']),
      last: () => ''
    },
    goblin: {
      label: 'Goblin e coboldo',
      m: () => syl(['Snik','Grib','Zug','Nab','Skr','Gnar','Bik','Yip','Krag','Mek','Ritz','Spl','Drub','Fnip'], ['git','nak','zz','ik','ok','bit','rat','gob','nik','ub']),
      f: () => syl(['Snik','Grib','Zig','Nab','Skra','Gni','Bik','Yip','Kri','Mek','Ritz','Pli'], ['ga','na','zza','ika','ola','bitta','rri','gi']),
      last: () => pick(['il Puzzolente','il Lesto','il Mordace','il Furbo','lo Storto','il Rognoso','lo Sdentato','il Piccolo','il Ladro di Galline','Mezzorecchio'])
    }
  };
  const VIRTUE = ['Speranza','Canto','Ardore','Gloria','Disperazione','Paura','Tormento','Rimpianto','Carità','Fede','Sorte','Ironia','Silenzio','Abisso','Cenere','Promessa','Ricerca','Vendetta'];

  function one(people, g) {
    const p = P[people] || P.umano;
    const gg = g === 'm' || g === 'f' ? g : (Math.random() < .5 ? 'm' : 'f');
    const src = p[gg];
    const first = typeof src === 'function' ? src() : pick(src);
    const last = p.last ? p.last(gg, first) : '';
    return { first, last, full: (first + (last ? ' ' + last : '')).trim(), g: gg, people };
  }

  const TAV_N = [['Drago','m'],['Sirena','f'],['Grifone','m'],['Cinghiale','m'],['Lanterna','f'],['Corvo','m'],['Volpe','f'],['Gigante','m'],['Botte','f'],['Unicorno','m'],['Martello','m'],['Rosa','f'],['Boccale','m'],['Cavaliere','m'],['Strega','f'],['Oca','f'],['Orso','m'],['Spada','f'],['Luna','f'],['Mulo','m']];
  const TAV_A = [['Ubriaco','Ubriaca'],['Dorato','Dorata'],['Zoppo','Zoppa'],['Dormiente','Dormiente'],['Rosso','Rossa'],['d\'Argento','d\'Argento'],['Spennato','Spennata'],['Allegro','Allegra'],['Senza Testa','Senza Testa'],['di Ferro','di Ferro'],['Danzante','Danzante'],['Affamato','Affamata'],['Sorridente','Sorridente'],['Cieco','Cieca'],['Fumante','Fumante']];
  function tavern() {
    const [n, g] = pick(TAV_N); const a = pick(TAV_A)[g === 'm' ? 0 : 1];
    const art = g === 'f' ? 'La' : (/^[AEIOU]/.test(n) ? 'L\'' : (/^(Gi|Sp|St|Z)/.test(n) ? 'Lo' : 'Il'));
    return (art === 'L\'' ? art : art + ' ') + n + ' ' + a;
  }
  function place() {
    return pick(['Rocca','Monte','Val','Borgo','Porto','Castel','Pian','Torre','Fonte','Ponte','Guado','Colle']) + pick(['nera','fredda','corvo',' del Lupo','scura','alta',' del Pino',' delle Rose',' di Sale','ombrosa',' dei Morti','grigia',' del Re','vento',' d\'Ossa']);
  }

  const TRAITS = {
    aspetto: ['Cicatrice che attraversa il sopracciglio','Occhi di due colori diversi','Tatuaggio tribale sul collo','Capelli raccolti in trecce strette','Sempre impeccabile e profumato','Vestiti logori e rattoppati','Dita macchiate d\'inchiostro','Voce roca e profonda','Altissimo, deve chinarsi sotto le porte','Gli mancano due denti davanti','Porta un monocolo incrinato','Mani callose da lavoratore','Odora sempre di fumo','Gioielli vistosi e un po\' falsi','Sorriso storto','Si muove con eleganza da ballerino','Pelle segnata dal sole','Una benda su un occhio','Unghie lunghe e curate','Pallido come chi non vede il sole'],
    carattere: ['Sospettoso con tutti','Gioviale e rumoroso','Taciturno, risponde a monosillabi','Chiacchierone instancabile','Arrogante e sprezzante','Timido, evita lo sguardo','Irascibile, si offende subito','Curioso fino all\'indiscrezione','Pignolo e precisissimo','Sognatore con la testa altrove','Sarcastico in ogni frase','Devoto e un po\' bigotto','Avido, conta tutto','Generoso oltre il buon senso','Coraggioso fino all\'imprudenza','Codardo ma simpatico','Malinconico','Ottimista contro ogni evidenza'],
    motivazione: ['Ripagare un debito pericoloso','Vendicare un familiare','Ritrovare un oggetto di famiglia perduto','Proteggere il proprio villaggio','Diventare ricco, in fretta','Ottenere il perdono di qualcuno','Scoprire la verità sul proprio passato','Fare carriera nella gilda','Sfuggire a un patto stipulato anni fa','Servire il proprio dio','Trovare un rimedio per una persona cara','Lasciare la città e vedere il mare','Essere ricordato in una canzone','Riprendersi la terra che gli è stata tolta'],
    segreto: ['È una spia al soldo di un nobile','Ha ucciso qualcuno, per sbaglio','È indebitato con la gilda dei ladri','È un nobile in incognito','Sente una voce che nessun altro sente','Ruba dal suo datore di lavoro','Ama la persona sbagliata','Conosce un passaggio segreto in città','Ha tradito i suoi vecchi compagni','Non è chi dice di essere','Nasconde un oggetto magico che non sa usare','Ha visto qualcosa che non doveva vedere'],
    manierismo: ['Si gratta il naso quando mente','Ripete l\'ultima parola di chi parla','Parla di sé in terza persona','Fischietta sempre la stessa canzone','Conta le monete di continuo','Cita proverbi a ogni occasione','Ride nervosamente','Usa parole difficili a sproposito','Sussurra anche quando non serve','Gesticola moltissimo','Chiama tutti «amico mio»','Mangiucchia qualcosa in ogni momento','Non guarda mai negli occhi','Fa domande a raffica']
  };
  const JOBS = ['Fabbro','Oste','Guardia cittadina','Mercante','Contadino','Pescatore','Sacerdote del villaggio','Cantastorie','Ladruncolo','Cacciatore','Erborista','Scriba','Marinaio','Minatore','Nobile decaduto','Carovaniere','Mendicante','Cartografo','Stalliere','Usuraio','Becchino','Levatrice','Cuoco','Esattore delle tasse'];
  const ALIGN = ['Legale buono','Neutrale buono','Caotico buono','Legale neutrale','Neutrale','Caotico neutrale','Legale malvagio','Neutrale malvagio','Caotico malvagio'];
  const PEOPLES = Object.keys(P).map(k => [k, P[k].label]);
  // da razza (nome inglese dei dati) a popolo dei nomi
  function peopleFor(race) {
    const r = String(race || '').toLowerCase();
    if (/half-orc|orc|bugbear|hobgoblin/.test(r)) return 'orco';
    if (/goblin|kobold/.test(r)) return 'goblin';
    if (/elf|eladrin|drow|shadar/.test(r) && !/half-elf/.test(r)) return 'elfo';
    if (/half-elf/.test(r)) return Math.random() < .5 ? 'elfo' : 'umano';
    if (/dwarf|duergar/.test(r)) return 'nano';
    if (/halfling/.test(r)) return 'halfling';
    if (/gnome/.test(r)) return 'gnomo';
    if (/dragonborn/.test(r)) return 'dragonide';
    if (/tiefling|aasimar/.test(r)) return 'tiefling';
    if (/goliath|firbolg/.test(r)) return 'nordico';
    return Math.random() < .8 ? 'umano' : 'nordico';
  }
  return { one, tavern, place, TRAITS, JOBS, ALIGN, PEOPLES, peopleFor, pick };
})();
