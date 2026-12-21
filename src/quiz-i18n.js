// Quiz do Fiki em inglês e espanhol: mesma ordem e mesmas categorias de QUIZ_PT (quiz.js).
// Cada item: [pergunta, [certa, errada, errada], explicação]. A primeira opção é sempre a certa.
// Inglês do Canadá (favourite, colour, metres); espanhol da Espanha (ordenador, móvil, zumo).

export const CATS_EN = {
  animais: 'Animals', espaco: 'Space', terra: 'Planet Earth', brasil: 'Foods of Brazil',
  espanha: 'Foods of Spain', canada: 'Foods of Canada', tec: 'Technology', hist: 'History of technology',
};
export const CATS_ES = {
  animais: 'Animales', espaco: 'Espacio', terra: 'Naturaleza de la Tierra', brasil: 'Comidas de Brasil',
  espanha: 'Comidas de España', canada: 'Comidas de Canadá', tec: 'Tecnología', hist: 'Historia de la tecnología',
};

export const QUIZ_EN = [
  // ---------- animals ----------
  ['What is the biggest animal in the world?', ['Blue whale', 'Elephant', 'Giraffe'], 'The blue whale is the biggest animal that ever lived: longer than two buses!'],
  ['Which animal sleeps upside down?', ['Bat', 'Owl', 'Parrot'], 'Bats sleep hanging by their little feet, upside down.'],
  ['How many legs does a spider have?', ['8', '6', '10'], 'A spider has 8 legs. Insects, like ants, have 6.'],
  ['How many arms does an octopus have?', ['8', '4', '2'], 'An octopus has 8 arms… and 3 hearts!'],
  ['Which of these lives in the sea but breathes air, like us?', ['Dolphin', 'Shark', 'Clownfish'], 'Dolphins are mammals: they swim up to the surface to breathe.'],
  ["What does a camel keep in its hump?", ['Fat', 'Water', 'Snacks for the trip'], 'The hump stores fat, which turns into energy on days without food.'],
  ['What is the fastest animal running on land?', ['Cheetah', 'Horse', 'A turtle on roller skates'], 'A cheetah can go over 100 km/h in a short sprint!'],
  ['Which animal changes colour?', ['Chameleon', 'Rabbit', 'Duck'], 'Chameleons change colour with the light, the heat and even their mood.'],
  ['Sloths are famous for being…', ['Very slow', 'Very noisy', 'Racing champions'], 'Sloths are so slow that tiny plants grow in their fur!'],
  // ---------- space ----------
  ['Which planet do we live on?', ['Earth', 'Mars', 'Jupiter'], 'We live on Earth, the blue planet.'],
  ['What is the biggest planet in the Solar System?', ['Jupiter', 'Earth', 'Mercury'], 'Jupiter is so big that more than a thousand Earths could fit inside it.'],
  ['The Sun is…', ['A star', 'A planet', 'A giant light bulb'], 'The Sun is a star: the one closest to us.'],
  ['Which planet has very famous rings?', ['Saturn', 'Venus', 'Mars'], "Saturn's rings are made of ice and little rocks."],
  ['Who was the first person to walk on the Moon?', ['Neil Armstrong', 'Santos Dumont', 'Santa Claus'], 'Neil Armstrong walked on the Moon in 1969.'],
  ['Which one is the red planet?', ['Mars', 'Neptune', 'Saturn'], 'Mars is red because of its rust-coloured dust.'],
  ['How many planets are there in the Solar System?', ['8', '3', '20'], "There are 8: Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus and Neptune."],
  ['Outside the spaceship, how does an astronaut breathe?', ['With air from the spacesuit', 'With a drinking straw', 'By holding their breath'], 'The spacesuit carries air so the astronaut can breathe in space.'],
  // ---------- planet Earth ----------
  ['What is the biggest ocean in the world?', ['Pacific', 'Atlantic', 'Indian'], 'The Pacific is the biggest ocean: bigger than all the continents put together!'],
  ['Where does rainwater come from?', ['The clouds', 'The trees', 'A tap in the sky'], 'Water rises as vapour, turns into clouds and falls back down as rain.'],
  ['What comes out of an erupting volcano?', ['Lava', 'Hot chocolate', 'Orange juice'], 'Lava comes out: melted rock, super hot!'],
  ['What is the biggest rainforest in the world?', ['The Amazon', 'Cotton Candy Forest', 'Big Bad Wolf Woods'], 'The Amazon is the biggest rainforest in the world, and much of it is in Brazil.'],
  ['What is the tallest mountain in the world?', ['Everest', 'Sugarloaf Mountain', 'Chocolate Hill'], 'Everest is almost 9,000 metres tall!'],
  ['What does a plant need to grow?', ['Water, light and air', 'Only fizzy drinks', 'Only TV'], 'A plant needs water, sunlight and air to make its own food.'],
  ['Which river carries the most water in the world?', ['The Amazon', 'The Kitchen Sink River', 'The Seine'], 'The Amazon River carries more water than any other river.'],
  ['When does a rainbow appear?', ['When the sun shines on raindrops', 'When the Moon sneezes', 'When someone paints the sky'], 'Sunlight goes through the raindrops and splits into colours.'],
  // ---------- foods of Brazil ----------
  ['A brigadeiro is mostly made of…', ['Condensed milk and chocolate', 'Beans and rice', 'Fish and lettuce'], 'A brigadeiro has condensed milk, chocolate and butter. Yum!'],
  ['Cheese bread (pão de queijo) is a famous treat from which Brazilian state?', ['Minas Gerais', 'Amazonas', 'Rio Grande do Sul'], 'Cheese bread is the pride of Minas Gerais.'],
  ['Feijoada is made with…', ['Black beans and meats', 'Strawberries and cream', 'Pasta and ketchup'], 'Feijoada has black beans and lots of kinds of meat.'],
  ['Tapioca is made from…', ['Cassava', 'Rice', 'Beach sand'], 'Tapioca is made from cassava starch.'],
  ['Açaí grows on…', ['A palm tree', 'A lettuce plant', 'A Christmas tree'], 'Açaí is the fruit of a palm tree from the Amazon.'],
  // ---------- foods of Spain ----------
  ['Paella is a famous dish from which country?', ['Spain', 'Japan', 'Canada'], 'Paella is from Spain, from the Valencia region: rice in a very wide pan.'],
  ['In Spain, churros are famous with…', ['Hot chocolate for dipping', 'Ketchup', 'Vegetable soup'], 'There, churros are dipped in a very thick hot chocolate.'],
  ['Gazpacho is a Spanish soup you eat…', ['Cold', 'Boiling hot', 'As a popsicle'], 'Gazpacho is a cold tomato soup, great in summer.'],
  ['A Spanish tortilla is made with…', ['Eggs and potatoes', 'Corn and beans', 'Bananas and chocolate'], 'A Spanish tortilla is a thick omelette with eggs and potatoes.'],
  // ---------- foods of Canada ----------
  ["Canada's maple syrup comes from…", ['A tree', 'A bee', 'A cow'], "It comes from the sap of the maple tree, the same leaf as on Canada's flag."],
  ['Poutine, from Canada, is fries with…', ['Cheese curds and gravy', 'Ice cream and banana', 'Jelly'], 'Poutine is fries with little cheese curds and a warm gravy.'],
  ["Which leaf is on Canada's flag?", ['Maple leaf', 'Banana leaf', 'Lettuce leaf'], "It's the maple leaf, from the tree that gives maple syrup."],
  ['In Canada, hot syrup poured on snow turns into…', ['A chewy candy', 'A snowman', 'A salty ice rock'], 'The syrup cools on the snow and becomes a chewy maple taffy lollipop!'],
  // ---------- technology ----------
  ['Which part is the computer\'s "brain"?', ['The processor', 'The chair', 'The lamp'], 'The processor does the maths and decides what the computer does.'],
  ['What is a computer mouse for?', ['Moving the little arrow on the screen', 'Eating cheese', 'Squeaking'], "The mouse moves the arrow on the screen. It's only called a mouse because of its shape!"],
  ['What is Wi-Fi?', ['Wireless internet', 'A kind of fish', 'An ice cream flavour'], 'Wi-Fi carries the internet through the air, with no wires.'],
  ['A robot works with…', ['Energy and programming', 'Only hugs', 'Grape juice'], 'A robot needs energy and a program that tells it what to do. Just like me!'],
  ['An app is…', ['A program on a phone', 'A fruit', 'A kind of sneaker'], 'An app is a program: a game, a map, music… all on the phone.'],
  ['What does recharging a battery mean?', ['Putting the energy back', 'Throwing the battery away', 'Painting it another colour'], 'Recharging means filling the battery with energy again. I love it!'],
  // ---------- history of technology ----------
  ['Who is called the "father of aviation" in Brazil?', ['Santos Dumont', 'Pelé', 'Monteiro Lobato'], 'Santos Dumont flew the 14-bis plane in 1906, in Paris.'],
  ['Before cell phones, how did people call each other?', ['A phone with a cord', 'Telepathy', 'A pigeon with a cell phone'], 'They used corded phones, invented about 150 years ago.'],
  ['Before electric light bulbs, how did people light their homes?', ['Candles and oil lamps', 'Trained fireflies', "The phone's flashlight"], 'They used candles and oil lamps, with real fire.'],
  ['The first computers were the size of…', ['A whole room', 'A matchbox', 'A button'], 'The first computers filled a whole room!'],
  ['The internet came into homes about…', ['30 years ago', '300 years ago', '3 days ago'], 'The internet started reaching homes about 30 years ago.'],
  ['The wheel is a very old invention. It is about…', ['5,000 years old', '50 years old', '5 days old'], 'The wheel was invented more than 5,000 years ago!'],
];

export const QUIZ_ES = [
  // ---------- animales ----------
  ['¿Cuál es el animal más grande del mundo?', ['Ballena azul', 'Elefante', 'Jirafa'], 'La ballena azul es el animal más grande que ha existido: ¡más larga que dos autobuses!'],
  ['¿Qué animal duerme boca abajo?', ['Murciélago', 'Búho', 'Loro'], 'El murciélago duerme colgado de sus patitas, cabeza abajo.'],
  ['¿Cuántas patas tiene una araña?', ['8', '6', '10'], 'La araña tiene 8 patas. Los insectos, como la hormiga, tienen 6.'],
  ['¿Cuántos brazos tiene un pulpo?', ['8', '4', '2'], 'El pulpo tiene 8 brazos… ¡y 3 corazones!'],
  ['¿Cuál de estos vive en el mar y respira aire, como nosotros?', ['Delfín', 'Tiburón', 'Pez payaso'], 'El delfín es un mamífero: sube a la superficie para respirar.'],
  ['¿Qué guarda el camello en la joroba?', ['Grasa', 'Agua', 'Merienda para el viaje'], 'La joroba guarda grasa, que se convierte en energía los días sin comida.'],
  ['¿Cuál es el animal más rápido corriendo en tierra?', ['Guepardo', 'Caballo', 'Una tortuga en patines'], '¡El guepardo pasa de 100 km/h en una carrera cortita!'],
  ['¿Qué animal cambia de color?', ['Camaleón', 'Conejo', 'Pato'], 'El camaleón cambia de color según la luz, el calor y hasta su humor.'],
  ['El perezoso es famoso por ser…', ['Muy lento', 'Muy ruidoso', 'Campeón de carreras'], '¡El perezoso es tan lento que le crecen algas en el pelo!'],
  // ---------- espacio ----------
  ['¿En qué planeta vivimos?', ['Tierra', 'Marte', 'Júpiter'], 'Vivimos en la Tierra, el planeta azul.'],
  ['¿Cuál es el planeta más grande del Sistema Solar?', ['Júpiter', 'Tierra', 'Mercurio'], 'Júpiter es tan grande que dentro cabrían más de mil Tierras.'],
  ['El Sol es…', ['Una estrella', 'Un planeta', 'Una bombilla gigante'], 'El Sol es una estrella: la que tenemos más cerquita.'],
  ['¿Qué planeta tiene unos anillos muy famosos?', ['Saturno', 'Venus', 'Marte'], 'Los anillos de Saturno son de hielo y piedritas.'],
  ['¿Quién fue la primera persona en pisar la Luna?', ['Neil Armstrong', 'Santos Dumont', 'Papá Noel'], 'Neil Armstrong pisó la Luna en 1969.'],
  ['¿Cuál es el planeta rojo?', ['Marte', 'Neptuno', 'Saturno'], 'Marte es rojo por un polvo color óxido.'],
  ['¿Cuántos planetas tiene el Sistema Solar?', ['8', '3', '20'], 'Son 8: Mercurio, Venus, Tierra, Marte, Júpiter, Saturno, Urano y Neptuno.'],
  ['Fuera de la nave, ¿cómo respira el astronauta?', ['Con el aire del traje espacial', 'Con una pajita', 'Aguantando la respiración'], 'El traje espacial lleva aire para que el astronauta respire en el espacio.'],
  // ---------- naturaleza de la Tierra ----------
  ['¿Cuál es el océano más grande del mundo?', ['Pacífico', 'Atlántico', 'Índico'], 'El Pacífico es el océano más grande: ¡más que todos los continentes juntos!'],
  ['¿De dónde viene el agua de la lluvia?', ['De las nubes', 'De los árboles', 'De un grifo en el cielo'], 'El agua sube como vapor, se convierte en nube y vuelve a caer como lluvia.'],
  ['¿Qué sale de un volcán en erupción?', ['Lava', 'Chocolate caliente', 'Zumo de naranja'], 'Sale lava: roca derretida, ¡muy caliente!'],
  ['¿Cuál es la selva tropical más grande del mundo?', ['La Amazonia', 'El Bosque de Algodón de Azúcar', 'El Bosque del Lobo Feroz'], 'La Amazonia es la selva tropical más grande del mundo, y gran parte está en Brasil.'],
  ['¿Cuál es la montaña más alta del mundo?', ['Everest', 'Pan de Azúcar', 'Monte de Chocolate'], '¡El Everest mide casi 9000 metros!'],
  ['¿Qué necesita una planta para crecer?', ['Agua, luz y aire', 'Solo refrescos', 'Solo tele'], 'La planta necesita agua, luz del sol y aire para fabricar su propio alimento.'],
  ['¿Qué río lleva más agua del mundo?', ['Amazonas', 'El Río del Fregadero', 'El Sena'], 'El río Amazonas lleva más agua que cualquier otro río.'],
  ['¿Cuándo aparece el arcoíris?', ['Cuando el sol brilla en las gotas de lluvia', 'Cuando la Luna estornuda', 'Cuando alguien pinta el cielo'], 'La luz del sol pasa por las gotitas de lluvia y se separa en colores.'],
  // ---------- comidas de Brasil ----------
  ['El brigadeiro se hace sobre todo con…', ['Leche condensada y chocolate', 'Alubias y arroz', 'Pescado y lechuga'], 'El brigadeiro lleva leche condensada, chocolate y mantequilla. ¡Mmm!'],
  ['¿De qué estado de Brasil es famoso el pan de queso (pão de queijo)?', ['Minas Gerais', 'Amazonas', 'Río Grande del Sur'], 'El pan de queso es el orgullo de Minas Gerais.'],
  ['La feijoada se hace con…', ['Alubias negras y carnes', 'Fresas y nata', 'Macarrones y kétchup'], 'La feijoada lleva alubias negras y varios tipos de carne.'],
  ['La tapioca se hace con…', ['Yuca', 'Arroz', 'Arena de playa'], 'La tapioca se hace con el almidón de la yuca.'],
  ['El açaí nace en…', ['Una palmera', 'Una mata de lechuga', 'Un árbol de Navidad'], 'El açaí es el fruto de una palmera de la Amazonia.'],
  // ---------- comidas de España ----------
  ['¿De qué país es famosa la paella?', ['España', 'Japón', 'Canadá'], 'La paella es de España, de Valencia: arroz en una sartén muy ancha.'],
  ['En España, los churros son famosos con…', ['Chocolate caliente para mojar', 'Kétchup', 'Sopa de verduras'], 'Allí los churros se mojan en un chocolate caliente bien espeso.'],
  ['El gazpacho es una sopa española que se toma…', ['Fría', 'Hirviendo', 'En forma de polo'], 'El gazpacho es una sopa fría de tomate, perfecta en verano.'],
  ['La tortilla española se hace con…', ['Huevo y patata', 'Maíz y alubias', 'Plátano y chocolate'], 'La tortilla española es una tortilla gordita de huevo y patata.'],
  // ---------- comidas de Canadá ----------
  ['El sirope de arce de Canadá viene de…', ['Un árbol', 'Una abeja', 'Una vaca'], 'Viene de la savia del arce, la misma hoja que hay en la bandera de Canadá.'],
  ['La poutine, de Canadá, son patatas fritas con…', ['Queso y salsa', 'Helado y plátano', 'Gelatina'], 'La poutine son patatas fritas con trocitos de queso y una salsa calentita.'],
  ['¿Qué hoja aparece en la bandera de Canadá?', ['Hoja de arce', 'Hoja de plátano', 'Hoja de lechuga'], 'Es la hoja de arce, el árbol que da el sirope de arce.'],
  ['En Canadá, el sirope caliente echado en la nieve se convierte en…', ['Un caramelo masticable', 'Un muñeco de nieve', 'Una piedra de hielo salada'], '¡El sirope se enfría en la nieve y se convierte en una piruleta masticable!'],
  // ---------- tecnología ----------
  ['¿Qué pieza es el «cerebro» del ordenador?', ['El procesador', 'La silla', 'La lámpara'], 'El procesador hace las cuentas y decide qué hace el ordenador.'],
  ['¿Para qué sirve el ratón del ordenador?', ['Mover la flechita en la pantalla', 'Comer queso', 'Hacer «iiic»'], 'El ratón mueve la flechita en la pantalla. ¡Solo se llama ratón por su forma!'],
  ['¿Qué es el wifi?', ['Internet sin cables', 'Un tipo de pez', 'Un sabor de helado'], 'El wifi lleva internet por el aire, sin necesidad de cables.'],
  ['Un robot funciona con…', ['Energía y programación', 'Solo abrazos', 'Zumo de uva'], 'El robot necesita energía y un programa que le diga qué hacer. ¡Como yo!'],
  ['Una aplicación (app) es…', ['Un programa en el móvil', 'Una fruta', 'Un tipo de zapatilla'], 'Una app es un programa: un juego, un mapa, música… todo en el móvil.'],
  ['¿Qué es recargar la batería?', ['Volver a llenarla de energía', 'Tirar la batería', 'Pintarla de otro color'], 'Recargar es llenar otra vez la batería de energía. ¡Me encanta!'],
  // ---------- historia de la tecnología ----------
  ['¿A quién llaman el «padre de la aviación» en Brasil?', ['Santos Dumont', 'Pelé', 'Monteiro Lobato'], 'Santos Dumont voló con el 14-bis en 1906, en París.'],
  ['Antes del móvil, ¿cómo se llamaba la gente?', ['Teléfono con cable', 'Telepatía', 'Una paloma con móvil'], 'Usaban el teléfono con cable, inventado hace unos 150 años.'],
  ['Antes de la bombilla eléctrica, ¿cómo se iluminaban las casas?', ['Velas y candiles', 'Luciérnagas entrenadas', 'La linterna del móvil'], 'Usaban velas y candiles, con fuego de verdad.'],
  ['Los primeros ordenadores eran del tamaño de…', ['Una sala entera', 'Una caja de cerillas', 'Un botón'], '¡Los primeros ordenadores llenaban una sala entera!'],
  ['Internet llegó a las casas hace más o menos…', ['30 años', '300 años', '3 días'], 'Internet empezó a llegar a las casas hace unos 30 años.'],
  ['La rueda es un invento muy antiguo. Tiene unos…', ['5000 años', '50 años', '5 días'], '¡La rueda se inventó hace más de 5000 años!'],
];

export const RIGHT_EN = ['Correct! You rock!', 'Yes! My processor is clapping!', 'Woohoo! Spot on!', 'Beep beep! Correct!', 'Awesome job!'];
export const WRONG_EN = ['Almost! Try again.', 'Oops, not that one. One more try!', 'Hmm… my sensor says no. Try another one!'];
export const RIGHT_ES = ['¡Acertaste! ¡Eres un crack!', '¡Eso es! ¡Mi procesador aplaude!', '¡Yuju! ¡Respuesta correcta!', '¡Bip bip! ¡Correcto!', '¡Lo has bordado!'];
export const WRONG_ES = ['¡Casi! Prueba otra vez.', 'Uy, esa no. ¡Otra oportunidad!', 'Mmm… mi sensor dice que no. ¡Prueba otra!'];
