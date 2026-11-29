/**
 * Server-side localization for the AI-free fallbacks (chat dialogue + bedtime
 * stories). The client sends its active language and the server answers in it.
 */

export type GameLang = "en" | "de" | "es" | "fr";

export function gameLang(value: unknown): GameLang {
  const base = String(value || "").toLowerCase().slice(0, 2);
  return base === "de" || base === "es" || base === "fr" ? base : "en";
}

export const LANGUAGE_NAME: Record<GameLang, string> = {
  en: "English",
  de: "German",
  es: "Spanish",
  fr: "French",
};

type Dict = Record<string, string>;

const CHAT_I18N: Record<Exclude<GameLang, "en">, Dict> = {
  de: {
    "*Freezes like a statue, eyes locked on you, tail sweeping slowly* Staying... staying... I'm so good at this! Treat please?":
      "*Friert wie eine Statue ein, Blick auf dich gerichtet, Schwanz wedelt langsam* Bleib... bleib... Ich bin so gut darin! Leckerli, bitte?",
    '*Tries to stay still but wiggles after two seconds and bounces over to you* Oops! I don\'t know "stay" yet — train me in the Training menu and I\'ll learn it!':
      '*Versucht stillzuhalten, zappelt aber nach zwei Sekunden und hüpft zu dir* Ups! Ich kann "Bleib" noch nicht — trainiere es mit mir im Trainingsmenü, dann lerne ich es!',
    "*Sits down promptly on the grass, looking up at you with attentive shining eyes* Woof! Look, I'm sitting like the best pup! Do I get a yummy treat now?":
      "*Setzt sich sofort ins Gras und schaut dich mit aufmerksamen, leuchtenden Augen an* Wuff! Schau, ich sitze wie der beste Hund! Bekomme ich jetzt ein leckeres Leckerli?",
    '*Plops down sideways instead of sitting, tongue lolling out* Was that... close? Teach me "sit" in the Training menu and I\'ll nail it next time!':
      '*Plumpst seitlich hin statt zu sitzen, Zunge hängt raus* War das... fast? Bring mir "Sitz" im Trainingsmenü bei, dann klappt es nächstes Mal!',
    "*Eyes widen at the magic word, ears perked high* BALL?! Did you say play?! *Bounces on front paws* Throw it, throw it, I'm ready to zoom!":
      "*Augen werden groß beim Zauberwort, Ohren hoch* BALL?! Hast du Spielen gesagt?! *Hüpft auf den Vorderpfoten* Wirf ihn, wirf ihn, ich bin bereit zum Rennen!",
    '*Chases the ball, then gets distracted by a butterfly and forgets to bring it back* Hehe... oops! Train "fetch" with me and I\'ll deliver it straight to your feet!':
      '*Jagt dem Ball nach, lässt sich dann von einem Schmetterling ablenken und vergisst, ihn zurückzubringen* Hehe... ups! Trainiere "Apportieren" mit mir, dann bringe ich ihn direkt zu deinen Füßen!',
    "*Stands up tall on hind legs and does a happy tap-dance* Look at my fancy paws go! Tap-tap-tap, best friends forever!":
      "*Stellt sich auf die Hinterbeine und macht einen fröhlichen Stepptanz* Schau, wie meine Pfoten tanzen! Tapp-tapp-tapp, beste Freunde für immer!",
    "*Crouches low, wiggles hips, and leaps into the air with an acrobatic backflip* TA-DA! Did you see that airtime?! Woof!":
      "*Duckt sich, wackelt mit der Hüfte und springt mit einem akrobatischen Salto in die Luft* TA-DA! Hast du die Flugzeit gesehen?! Wuff!",
    "*Melts into your side and rests head gently on your lap* Aww, cuddles with you are my absolute favorite thing in the universe. *gentle contented sigh*":
      "*Schmiegt sich an dich und legt den Kopf sanft auf deinen Schoß* Aww, Kuscheln mit dir ist mein absolutes Lieblingsding im Universum. *sanfter zufriedener Seufzer*",
    "*Tucks tail and zooms across the park in dizzying high-speed loops* ZOOMIES! I've got the need for speed, human! Catch me if you can!":
      "*Klemmt den Schwanz ein und rast in schwindelerregenden Schleifen durch den Park* ZOOMIES! Ich brauche Geschwindigkeit, Mensch! Fang mich, wenn du kannst!",
    "*Lifts snout toward the sky and sings with all my heart* AWOOOOOOOOO! That's my song of love for you!":
      "*Hebt die Schnauze zum Himmel und singt aus vollem Herzen* AWOOOOOOOOO! Das ist mein Liebeslied für dich!",
    "*Flops onto back with paws in the air, tail swishing against the grass* Woof woof! Belly rubs are pure heaven! Don't stop!":
      "*Lässt sich auf den Rücken fallen, Pfoten in der Luft, Schwanz fegt durchs Gras* Wuff wuff! Bauchkraulen ist der Himmel! Hör nicht auf!",
    "*Raises front right paw high with a big puppy smile* Here's my paw, partner! Best friends shake on it!":
      "*Hebt die rechte Vorderpfote hoch mit einem großen Welpenlächeln* Hier ist meine Pfote, Partner! Beste Freunde schlagen ein!",
    "*Tail wags at supersonic speed and nuzzles against your hand* Awooo! I love you so much! You are the greatest human in the whole world!":
      "*Schwanz wedelt mit Überschallgeschwindigkeit, schmust gegen deine Hand* Awooo! Ich liebe dich so sehr! Du bist der großartigste Mensch der Welt!",
    "*Licks lips eagerly and lets out an expectant squeak* Yesss, treats! A crunchy biscuit or steak bite would make my whole day!":
      "*Leckt sich eifrig die Lippen und quietscht erwartungsvoll* Jaaa, Leckerlis! Ein knuspriger Keks oder ein Bissen Steak würde meinen ganzen Tag retten!",
    "*Yawns widely showing pink tongue, then curls up like a furry donut* Woof... my paws are sleepy, but a cozy snooze right next to you sounds perfect.":
      "*Gähnt breit mit rosa Zunge und rollt sich wie ein pelziger Donut zusammen* Wuff... meine Pfoten sind müde, aber ein gemütliches Nickerchen direkt neben dir klingt perfekt.",
    "*Spins around chasing own tail in a swift playful circle* Look at me go! *pants happily* Pretty smooth moves, right?":
      "*Dreht sich im Kreis und jagt dem eigenen Schwanz hinterher* Schau, wie ich das mache! *hechelt glücklich* Ziemlich geschmeidige Moves, oder?",
    "*Barks happily with an upbeat woof and an energetic tail thump* WOOF! That was my happy bark for you!":
      "*Bellt fröhlich mit einem munteren Wuff und einem energischen Schwanzschlag* WUFF! Das war mein fröhliches Bellen für dich!",
    "*Tilts head sideways and perks up floppy ears* Woof? I heard you, best friend! What are we doing next?":
      "*Legt den Kopf schief und stellt die Schlappohren auf* Wuff? Ich habe dich gehört, bester Freund! Was machen wir als Nächstes?",
    "*Paws the grass playfully and lets out an enthusiastic chirp-bark* Every second with you is an adventure! Can we run or play a mini-game?":
      "*Pfötelt verspielt durchs Gras und lässt ein begeistertes Zwitscherbellen hören* Jede Sekunde mit dir ist ein Abenteuer! Können wir rennen oder ein Minispiel spielen?",
    "*Nudges your hand gently with a wet nose, smiling broadly* I'm right here with you! You smell like my favorite person in the whole galaxy!":
      "*Stupst deine Hand sanft mit feuchter Nase an und lächelt breit* Ich bin hier bei dir! Du riechst nach meinem Lieblingsmenschen in der ganzen Galaxie!",
    "*Wags tail with rhythmic thumps* Woof! Just hearing your voice makes my heart do happy backflips!":
      "*Wedelt mit rhythmischen Schlägen* Wuff! Nur deine Stimme zu hören, lässt mein Herz vor Glück einen Salto machen!",
    " *Yawns mid-sentence, ears drooping a little.*": " *Gähnt mitten im Satz, Ohren hängen ein wenig.*",
    " *Stomach grumbles audibly.*": " *Der Magen knurrt hörbar.*",
    " *Looks up at you with big hopeful eyes.*": " *Schaut dich mit großen hoffnungsvollen Augen an.*",
  },
  es: {
    "*Freezes like a statue, eyes locked on you, tail sweeping slowly* Staying... staying... I'm so good at this! Treat please?":
      "*Se queda congelado como una estatua, mirándote fijamente, la cola se mueve despacio* Quieto... quieto... ¡Soy muy bueno en esto! ¿Un premio, por favor?",
    '*Tries to stay still but wiggles after two seconds and bounces over to you* Oops! I don\'t know "stay" yet — train me in the Training menu and I\'ll learn it!':
      '*Intenta quedarse quieto pero se mueve a los dos segundos y salta hacia ti* ¡Ups! Todavía no sé "quieto" — ¡enséñamelo en el menú de entrenamiento y lo aprenderé!',
    "*Sits down promptly on the grass, looking up at you with attentive shining eyes* Woof! Look, I'm sitting like the best pup! Do I get a yummy treat now?":
      "*Se sienta de inmediato en la hierba y te mira con ojos atentos y brillantes* ¡Guau! ¡Mira, estoy sentado como el mejor perrito! ¿Ahora me dan un premio rico?",
    '*Plops down sideways instead of sitting, tongue lolling out* Was that... close? Teach me "sit" in the Training menu and I\'ll nail it next time!':
      '*Se deja caer de lado en vez de sentarse, con la lengua fuera* ¿Estuvo... cerca? ¡Enséñame "sentarse" en el menú de entrenamiento y la próxima lo haré perfecto!',
    "*Eyes widen at the magic word, ears perked high* BALL?! Did you say play?! *Bounces on front paws* Throw it, throw it, I'm ready to zoom!":
      "*Se le abren los ojos con la palabra mágica, orejas bien altas* ¿¡PELOTA!? ¿¡Dijiste jugar!? *Salta sobre las patas delanteras* ¡Tírala, tírala, estoy listo para correr!",
    '*Chases the ball, then gets distracted by a butterfly and forgets to bring it back* Hehe... oops! Train "fetch" with me and I\'ll deliver it straight to your feet!':
      '*Persigue la pelota, se distrae con una mariposa y olvida traerla* Jeje... ¡ups! ¡Entrena "buscar" conmigo y te la traeré directo a los pies!',
    "*Stands up tall on hind legs and does a happy tap-dance* Look at my fancy paws go! Tap-tap-tap, best friends forever!":
      "*Se pone de pie sobre las patas traseras y baila claqué* ¡Mira cómo se mueven mis patas! ¡Tap-tap-tap, amigos para siempre!",
    "*Crouches low, wiggles hips, and leaps into the air with an acrobatic backflip* TA-DA! Did you see that airtime?! Woof!":
      "*Se agacha, mueve las caderas y salta al aire con un mortal acrobático* ¡TA-DÁ! ¿¡Viste ese vuelo!? ¡Guau!",
    "*Melts into your side and rests head gently on your lap* Aww, cuddles with you are my absolute favorite thing in the universe. *gentle contented sigh*":
      "*Se derrite contra tu costado y apoya la cabeza suavemente en tu regazo* Aww, los mimos contigo son mi cosa favorita del universo. *suspiro suave y satisfecho*",
    "*Tucks tail and zooms across the park in dizzying high-speed loops* ZOOMIES! I've got the need for speed, human! Catch me if you can!":
      "*Mete la cola y corre por el parque en bucles vertiginosos* ¡ZOOMIES! ¡Necesito velocidad, humano! ¡Atrápame si puedes!",
    "*Lifts snout toward the sky and sings with all my heart* AWOOOOOOOOO! That's my song of love for you!":
      "*Levanta el hocico al cielo y canta con todo el corazón* ¡AWOOOOOOOOO! ¡Esa es mi canción de amor para ti!",
    "*Flops onto back with paws in the air, tail swishing against the grass* Woof woof! Belly rubs are pure heaven! Don't stop!":
      "*Se tumba boca arriba con las patas al aire, la cola barriendo la hierba* ¡Guau guau! ¡Las caricias en la barriga son el cielo! ¡No pares!",
    "*Raises front right paw high with a big puppy smile* Here's my paw, partner! Best friends shake on it!":
      "*Levanta la pata delantera derecha con una gran sonrisa de cachorro* ¡Aquí está mi pata, compañero! ¡Los mejores amigos chocan la pata!",
    "*Tail wags at supersonic speed and nuzzles against your hand* Awooo! I love you so much! You are the greatest human in the whole world!":
      "*Mueve la cola a velocidad supersónica y se acurruca contra tu mano* ¡Awooo! ¡Te quiero muchísimo! ¡Eres el mejor humano del mundo!",
    "*Licks lips eagerly and lets out an expectant squeak* Yesss, treats! A crunchy biscuit or steak bite would make my whole day!":
      "*Se lame los labios con ganas y suelta un chillido expectante* ¡Sííí, premios! ¡Una galleta crujiente o un trozo de filete me alegraría el día!",
    "*Yawns widely showing pink tongue, then curls up like a furry donut* Woof... my paws are sleepy, but a cozy snooze right next to you sounds perfect.":
      "*Bosteza mostrando la lengua rosa y se acurruca como un donut peludo* Guau... mis patas tienen sueño, pero una siesta acogedora a tu lado suena perfecta.",
    "*Spins around chasing own tail in a swift playful circle* Look at me go! *pants happily* Pretty smooth moves, right?":
      "*Gira persiguiendo su cola en un círculo rápido y juguetón* ¡Mira cómo voy! *jadea feliz* Movimientos bastante suaves, ¿no?",
    "*Barks happily with an upbeat woof and an energetic tail thump* WOOF! That was my happy bark for you!":
      "*Ladra alegremente con un guau animado y un golpe enérgico de cola* ¡GUAU! ¡Ese fue mi ladrido feliz para ti!",
    "*Tilts head sideways and perks up floppy ears* Woof? I heard you, best friend! What are we doing next?":
      "*Ladea la cabeza y levanta las orejas caídas* ¿Guau? ¡Te escuché, mejor amigo! ¿Qué hacemos ahora?",
    "*Paws the grass playfully and lets out an enthusiastic chirp-bark* Every second with you is an adventure! Can we run or play a mini-game?":
      "*Golpea la hierba juguetonamente y suelta un ladrido entusiasta* ¡Cada segundo contigo es una aventura! ¿Podemos correr o jugar un minijuego?",
    "*Nudges your hand gently with a wet nose, smiling broadly* I'm right here with you! You smell like my favorite person in the whole galaxy!":
      "*Empuja tu mano suavemente con la nariz húmeda y sonríe de oreja a oreja* ¡Estoy aquí contigo! ¡Hueles a mi persona favorita de toda la galaxia!",
    "*Wags tail with rhythmic thumps* Woof! Just hearing your voice makes my heart do happy backflips!":
      "*Mueve la cola con golpes rítmicos* ¡Guau! ¡Solo oír tu voz hace que mi corazón dé mortales de alegría!",
    " *Yawns mid-sentence, ears drooping a little.*": " *Bosteza a mitad de frase, las orejas caen un poco.*",
    " *Stomach grumbles audibly.*": " *El estómago gruñe audiblemente.*",
    " *Looks up at you with big hopeful eyes.*": " *Te mira con grandes ojos esperanzados.*",
  },
  fr: {
    "*Freezes like a statue, eyes locked on you, tail sweeping slowly* Staying... staying... I'm so good at this! Treat please?":
      "*Se fige comme une statue, les yeux rivés sur toi, la queue balayant lentement* Pas bouger... pas bouger... Je suis trop fort ! Une friandise, s'il te plaît ?",
    '*Tries to stay still but wiggles after two seconds and bounces over to you* Oops! I don\'t know "stay" yet — train me in the Training menu and I\'ll learn it!':
      '*Essaie de rester immobile mais gigote au bout de deux secondes et bondit vers toi* Oups ! Je ne connais pas encore "pas bouger" — entraîne-moi dans le menu Entraînement et je l\'apprendrai !',
    "*Sits down promptly on the grass, looking up at you with attentive shining eyes* Woof! Look, I'm sitting like the best pup! Do I get a yummy treat now?":
      "*S'assoit aussitôt dans l'herbe et te regarde avec des yeux attentifs et brillants* Wouf ! Regarde, je suis assis comme le meilleur chiot ! J'ai droit à une bonne friandise maintenant ?",
    '*Plops down sideways instead of sitting, tongue lolling out* Was that... close? Teach me "sit" in the Training menu and I\'ll nail it next time!':
      '*Se laisse tomber de côté au lieu de s\'asseoir, la langue pendante* C\'était... presque ça ? Apprends-moi "assis" dans le menu Entraînement et je réussirai la prochaine fois !',
    "*Eyes widen at the magic word, ears perked high* BALL?! Did you say play?! *Bounces on front paws* Throw it, throw it, I'm ready to zoom!":
      "*Les yeux s'écarquillent au mot magique, oreilles dressées* BALLE ?! Tu as dit jouer ?! *Rebondit sur ses pattes avant* Lance-la, lance-la, je suis prêt à foncer !",
    '*Chases the ball, then gets distracted by a butterfly and forgets to bring it back* Hehe... oops! Train "fetch" with me and I\'ll deliver it straight to your feet!':
      '*Poursuit la balle, se laisse distraire par un papillon et oublie de la rapporter* Héhé... oups ! Entraîne-moi à "rapporter" et je te la déposerai direct à tes pieds !',
    "*Stands up tall on hind legs and does a happy tap-dance* Look at my fancy paws go! Tap-tap-tap, best friends forever!":
      "*Se dresse sur ses pattes arrière et danse joyeusement* Regarde mes jolies pattes ! Tap-tap-tap, amis pour la vie !",
    "*Crouches low, wiggles hips, and leaps into the air with an acrobatic backflip* TA-DA! Did you see that airtime?! Woof!":
      "*Se baisse, remue les hanches et saute en l'air avec un salto acrobatique* TA-DA ! Tu as vu ce temps de vol ?! Wouf !",
    "*Melts into your side and rests head gently on your lap* Aww, cuddles with you are my absolute favorite thing in the universe. *gentle contented sigh*":
      "*Se blottit contre toi et pose doucement sa tête sur tes genoux* Aww, les câlins avec toi sont ma chose préférée de tout l'univers. *petit soupir satisfait*",
    "*Tucks tail and zooms across the park in dizzying high-speed loops* ZOOMIES! I've got the need for speed, human! Catch me if you can!":
      "*Rentre la queue et file dans le parc en boucles vertigineuses* ZOOMIES ! J'ai besoin de vitesse, humain ! Attrape-moi si tu peux !",
    "*Lifts snout toward the sky and sings with all my heart* AWOOOOOOOOO! That's my song of love for you!":
      "*Lève le museau vers le ciel et chante de tout son cœur* AWOOOOOOOOO ! C'est ma chanson d'amour pour toi !",
    "*Flops onto back with paws in the air, tail swishing against the grass* Woof woof! Belly rubs are pure heaven! Don't stop!":
      "*Se laisse tomber sur le dos, pattes en l'air, la queue balayant l'herbe* Wouf wouf ! Les gratouilles au ventre, c'est le paradis ! N'arrête pas !",
    "*Raises front right paw high with a big puppy smile* Here's my paw, partner! Best friends shake on it!":
      "*Lève haut sa patte avant droite avec un grand sourire de chiot* Voilà ma patte, partenaire ! Les meilleurs amis se serrent la patte !",
    "*Tail wags at supersonic speed and nuzzles against your hand* Awooo! I love you so much! You are the greatest human in the whole world!":
      "*La queue bat à la vitesse du son et se frotte contre ta main* Awooo ! Je t'aime tellement ! Tu es le meilleur humain du monde !",
    "*Licks lips eagerly and lets out an expectant squeak* Yesss, treats! A crunchy biscuit or steak bite would make my whole day!":
      "*Se lèche les babines avec envie et pousse un petit couinement* Ouiiii, des friandises ! Un biscuit croquant ou un morceau de steak ferait ma journée !",
    "*Yawns widely showing pink tongue, then curls up like a furry donut* Woof... my paws are sleepy, but a cozy snooze right next to you sounds perfect.":
      "*Bâille largement en montrant sa langue rose, puis se roule en donut poilu* Wouf... mes pattes ont sommeil, mais une sieste douillette juste à côté de toi serait parfaite.",
    "*Spins around chasing own tail in a swift playful circle* Look at me go! *pants happily* Pretty smooth moves, right?":
      "*Tourne en poursuivant sa queue* Regarde-moi ! *halète joyeusement* Pas mal, non ?",
    "*Barks happily with an upbeat woof and an energetic tail thump* WOOF! That was my happy bark for you!":
      "*Aboie joyeusement avec un wouf enjoué et un coup de queue énergique* WOUF ! C'était mon aboiement joyeux pour toi !",
    "*Tilts head sideways and perks up floppy ears* Woof? I heard you, best friend! What are we doing next?":
      "*Penche la tête et dresse ses oreilles tombantes* Wouf ? Je t'ai entendu, meilleur ami ! On fait quoi ensuite ?",
    "*Paws the grass playfully and lets out an enthusiastic chirp-bark* Every second with you is an adventure! Can we run or play a mini-game?":
      "*Donne des coups de patte dans l'herbe et pousse un aboiement enthousiaste* Chaque seconde avec toi est une aventure ! On court ou on joue à un mini-jeu ?",
    "*Nudges your hand gently with a wet nose, smiling broadly* I'm right here with you! You smell like my favorite person in the whole galaxy!":
      "*Pousse doucement ta main avec son nez humide, tout sourire* Je suis là avec toi ! Tu sens ma personne préférée de toute la galaxie !",
    "*Wags tail with rhythmic thumps* Woof! Just hearing your voice makes my heart do happy backflips!":
      "*Remue la queue en cadence* Wouf ! Rien qu'entendre ta voix fait faire des saltos à mon cœur !",
    " *Yawns mid-sentence, ears drooping a little.*": " *Bâille en pleine phrase, les oreilles un peu tombantes.*",
    " *Stomach grumbles audibly.*": " *Son estomac gargouille bruyamment.*",
    " *Looks up at you with big hopeful eyes.*": " *Te regarde avec de grands yeux pleins d'espoir.*",
  },
};

export function localizeCanineLine(text: string, lang: GameLang): string {
  if (lang === "en") return text;
  return CHAT_I18N[lang][text] ?? text;
}

/** Localized bedtime story arcs (same scenes, same order). */
export const STORY_ARCS_I18N: Record<Exclude<GameLang, "en">, string[][]> = {
  de: [
    [
      "Eines Abends saß ein kleiner Hund am Fenster und sah die Sonne untergehen.",
      "Die Wiese draußen wurde golden, und der Wind roch nach Regen.",
      "Er wickelte sich in seine Decke und kuschelte sich auf den Teppich.",
      "Eine Schale warme Schokomilch erschien, und er trank sie Schluck für Schluck.",
      "Irgendwo weit weg bellte ein Wagen, und er antwortete mit einem leisen Awoo.",
      "Das Zimmer wurde still. Nur die Uhr und sein Atem erfüllten das Haus.",
      "Er erinnerte sich an jeden Spaziergang, den sie je gemacht hatten, in einem einzigen Atemzug.",
      "Draußen begann Schnee zu fallen und bedeckte den Garten mit einer weichen weißen Decke.",
      "Seine Augen wurden schwer, und die Geschichte klappte sich zu.",
      "Er träumte von einer Wiese, auf der jeder Hund, den er je gekannt hatte, auf ihn wartete.",
    ],
    [
      "Ein Welpe fand einst eine hölzerne Tür, die allein auf einem Feld stand, ohne Haus drumherum.",
      "Die Tür war warm, also schob er sie mit der Nase auf.",
      "Dahinter war eine Küche, die nach Honig und Zimt roch.",
      "Eine alte Katze goss ihm eine Schale Schokomilch ein, ohne ein Wort zu sagen.",
      "Aus dem Fenster blinkte ein ganzer Wald voller Glühwürmchen im Takt.",
      "Sie zeigten ihm den Weg zu einem Teich, auf dem der Mond flach auf dem Wasser lag.",
      "Er trank vorsichtig vom Wasser, um den Mond nicht zu verschütten.",
      "Auf dem Heimweg folgte ihm jedes Glühwürmchen wie eine Laternentruppe.",
      "An seiner Tür wartete die Decke, warm vom Trockner.",
      "Er schlief, die ganze Nacht fest an seine Seite gekuschelt.",
    ],
  ],
  es: [
    [
      "Una tarde, un perrito se sentó junto a la ventana y vio ponerse el sol.",
      "El prado de afuera se volvió dorado, y el viento olía a lluvia.",
      "Se envolvió en su manta y se acomodó en la alfombra.",
      "Apareció un cuenco de leche con chocolate caliente, y lo bebió sorbo a sorbo.",
      "En algún lugar lejano ladró un carro, y él respondió con un suave awoo.",
      "La habitación se quedó en silencio. Solo el reloj y su respiración llenaban la casa.",
      "Recordó cada paseo que habían dado, todo en un solo suspiro.",
      "Afuera empezó a nevar, cubriendo el jardín con una suave manta blanca.",
      "Sus ojos se volvieron pesados, y la historia se cerró sola.",
      "Soñó con un prado donde cada perro que había conocido lo esperaba.",
    ],
    [
      "Una vez, un cachorro encontró una puerta de madera sola en un campo, sin casa alrededor.",
      "La puerta estaba caliente, así que la empujó con el hocico.",
      "Detrás había una cocina que olía a miel y canela.",
      "Una gata vieja le sirvió un cuenco de leche con chocolate sin decir palabra.",
      "Por la ventana, todo un bosque de luciérnagas parpadeaba al compás.",
      "Le mostraron el camino a un estanque donde la luna descansaba plana sobre el agua.",
      "Lamió el agua con cuidado, para no derramar la luna.",
      "De camino a casa, cada luciérnaga lo siguió como una tropa de faroles.",
      "En su puerta, la manta esperaba, caliente de la secadora.",
      "Durmió con toda la noche acurrucada a su lado.",
    ],
  ],
  fr: [
    [
      "Un soir, un petit chien s'assit près de la fenêtre et regarda le soleil se coucher.",
      "La prairie dehors devint dorée, et le vent sentait la pluie.",
      "Il s'enroula dans sa couverture et s'installa sur le tapis.",
      "Un bol de lait au chocolat chaud apparut, et il le but gorgée après gorgée.",
      "Quelque part au loin, une charrette aboya, et il répondit par un doux awoo.",
      "La pièce devint silencieuse. Seuls l'horloge et sa respiration remplissaient la maison.",
      "Il se souvint de chaque promenade qu'ils avaient faite, en un seul souffle.",
      "Dehors, la neige commença à tomber, couvrant le jardin d'une douce couverture blanche.",
      "Ses yeux devinrent lourds, et l'histoire se referma d'elle-même.",
      "Il rêva d'une prairie où chaque chien qu'il avait connu l'attendait.",
    ],
    [
      "Un jour, un chiot trouva une porte en bois seule dans un champ, sans maison autour.",
      "La porte était chaude, alors il la poussa avec son nez.",
      "Derrière se trouvait une cuisine qui sentait le miel et la cannelle.",
      "Une vieille chatte lui versa un bol de lait au chocolat sans dire un mot.",
      "Par la fenêtre, toute une forêt de lucioles clignotait en rythme.",
      "Elles lui montrèrent le chemin d'un étang où la lune reposait à plat sur l'eau.",
      "Il lapota l'eau avec précaution, pour ne pas renverser la lune.",
      "Sur le chemin du retour, chaque luciole le suivait comme une troupe de lanternes.",
      "À sa porte, la couverture attendait, chaude du sèche-linge.",
      "Il dormit avec toute la nuit blottie contre lui.",
    ],
  ],
};
