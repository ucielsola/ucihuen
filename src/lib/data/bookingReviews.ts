import { BOOKING_URL } from '../config';
import type { Review } from '../services/reviews';

interface RawBookingReview {
	id: string;
	author: string;
	rating: number;
	date: string;
	timestamp: number;
	title?: string;
	positive?: string;
	negative?: string;
	reply?: string;
}

const BOOKING_REVIEWS_URL = `${BOOKING_URL}#tab-reviews`;

const rawBookingReviews: RawBookingReview[] = [
	{
		id: 'booking-92b46684c649747e',
		author: 'Mflorfp',
		rating: 10,
		date: '17/09/2026',
		timestamp: 1789684622000,
		title: 'Hermosa cabaña',
		positive:
			'La cabaña es muy cómoda y completa. Se encuentra cerca del colectivo que lleva al lago y a pocas cuadras del centro. Gustavo nos atendió de maravillas y estuvo pendiente todo el tiempo de lo que necesitábamos.',
		negative: 'Nada. Todo perfecto.',
		reply: 'Gracias por tu comentario\nLos espero nuevamente\nSaludos'
	},
	{
		id: 'booking-fc4f98ac6c54e89b',
		author: 'Fernanda',
		rating: 10,
		date: '04/07/2026',
		timestamp: 1783193646000,
		positive: 'Todo y la buena onda del dueño'
	},
	{
		id: 'booking-7c133ddb977074bb',
		author: 'Natali',
		rating: 10,
		date: '05/04/2026',
		timestamp: 1775415919000,
		title: 'ESPECTACULAR 👌',
		positive:
			'El lugar en si es hermoso💚\nLa cabaña super linda,el patio en el cual predominan árboles, lo hace aun mas acogedor☆♡\nEl dueño super amable♡,tambien te brinda toda la información del lugar ya sea senderos y demas.\nUN 10☆☆☆ SUPER RECOMENDABLE!',
		reply:
			'Gracias por tu comentario! \nLos esperamos cuando gusten para seguir disfrutando de Lago Puelo'
	},
	{
		id: 'booking-b423179e05f9321c',
		author: 'Verena',
		rating: 9,
		date: '28/02/2026',
		timestamp: 1772285231000,
		title: 'Sehr empfehlenswert',
		positive: 'Schönes Haus, gut ausgestattet. Ruhige Lage. Netter Vermieter. Sehr zu empfehlen.'
	},
	{
		id: 'booking-a981060889c6029d',
		author: 'Tomás',
		rating: 9,
		date: '22/02/2026',
		timestamp: 1771800750000,
		positive:
			'Me parecio excelente lugar para alojarse durante las vacaciones, comodo, cerca del parque nacional lago puelo, y no estoy de acuerdo con los comentarios de las arañas, siendo que en 1 semana vimos solo 4 que no superaban el tamaño de una uña.',
		negative:
			'Creo que la limpieza puede mejorar, aunque solo lo digo porque no ofrecen servicio de limpieza ni cambio de sabanas, solo de toallas, por lo demas, impecable.'
	},
	{
		id: 'booking-26cc5dfdfffae36b',
		author: 'Sabrina',
		rating: 10,
		date: '21/02/2026',
		timestamp: 1771696629000,
		positive:
			'La cabaña entre árboles y la montaña es una belleza \nLa ubicación es genial, cabaña amplia, muy bien equipada y cómoda.',
		negative:
			'En el baño el inodoro estaba en una posición un poco incómoda , pero eso no opaca la perfección del resto de la cabaña.'
	},
	{
		id: 'booking-cf303b362c60a982',
		author: 'Levian',
		rating: 10,
		date: '21/02/2026',
		timestamp: 1771637036000,
		positive: 'El patio que tiene para poder relajarse al aire libre apenas llegas 🙌🏻',
		reply: 'Me alegro que se sintieran en su casa\nHasta la próxima!'
	},
	{
		id: 'booking-ee8b1c509d47e4f7',
		author: 'Antonio',
		rating: 10,
		date: '19/02/2026',
		timestamp: 1771515735000,
		positive: 'La tranquilidad \nLa comodidad \nEl paisaje'
	},
	{
		id: 'booking-a3f8240d16b60008',
		author: 'Julio',
		rating: 10,
		date: '08/02/2026',
		timestamp: 1770579340000,
		title: 'Excelentes Cabañas',
		positive: 'Cabañas hermosas, rodeadas de árboles frutales...',
		negative: 'Nada'
	},
	{
		id: 'booking-d460e0d59a647ad1',
		author: 'Carlos',
		rating: 9,
		date: '03/02/2026',
		timestamp: 1770132563000,
		title: 'Un lindo lugar para pasear y descansar',
		positive: 'El entorno, la ubicación, la amabilidad del anfitrión',
		negative: 'Básicamente los colchones, están un poco vencidos.'
	},
	{
		id: 'booking-5d00cbb84c5c0005',
		author: 'Vera',
		rating: 10,
		date: '27/01/2026',
		timestamp: 1769479239000,
		positive: 'Lugar muy lindo',
		reply: 'Gracias\nLos espero nuevamente\nSaludos'
	},
	{
		id: 'booking-3b3a344f9fad67d2',
		author: 'Eliana',
		rating: 10,
		date: '18/01/2026',
		timestamp: 1768703449000,
		title: 'Hermosa experiencia!',
		positive: 'La cabaña es preciosa, amplia y cómoda. Rodeada de árboles! Los anfitriones un 10!',
		negative: 'Todo estuvo perfecto.',
		reply: 'Gracias por tu comentario\nExcelentes huéspedes\nLos esperamos nuevamente'
	},
	{
		id: 'booking-901f90f8073fc10a',
		author: 'Delina',
		rating: 9,
		date: '08/01/2026',
		timestamp: 1767831751000,
		positive: 'Me gustó la tranquilidad ,la ubicación es excelente',
		reply: 'Gracias por tu comentario\nLos esperamos nuevamente'
	},
	{
		id: 'booking-b0c1877707aca896',
		author: 'Patricia',
		rating: 8,
		date: '08/12/2025',
		timestamp: 1765152226000,
		positive: 'La tranquilidad',
		negative: 'Poca iluminación en el interior'
	},
	{
		id: 'booking-9db379287f51001b',
		author: 'Jorge',
		rating: 10,
		date: '03/12/2025',
		timestamp: 1764782746000,
		positive:
			'Muy cerca del Parque Nacional Lago Puelo. La cabaña es muy cómoda. Tiene todo lo necesario. Rodeada de árboles y plantas. Con estacionamiento pegado a la cabaña. Gustavo, el anfitrión, muy amable.\nTodo ok!',
		negative: 'Nada. Todo perfecto.',
		reply:
			'Gracias por tu comentario\nFue muy agradable conocerlos y espero vuelvan pronto\nSaludos\nTavo... \nCABAÑASᨊUCIHUEN'
	},
	{
		id: 'booking-2bda75b6bcd025db',
		author: 'Montiel',
		rating: 9,
		date: '17/07/2025',
		timestamp: 1752769094000,
		title: 'Excelente lugar para poder descansar rodeado de naturaleza.',
		positive:
			'La ubicacion de la cabaña es excelente. Rodeado de naturaleza por todos lados. Las montañas por delante y atras.\nEl patio se disfruta muchisimo, bien cuidado, con cesped. El anfitrion muy atento. Les dejo a mis hijos una calesita en el patio que la disfrutaron muchisimo. Nos hizo un cambio de toallas y toallones y tambien nos ofrecio cambio de sabanas. \nTenes que tener un vehiculo para moverte por el pueblo ya que esta un poco alejado del centro.\nEl lugar es para poder disfrutar de la tranquilidad y paz.',
		negative:
			'dentro de la cabaña  encontramos muchisimas arañas por todos lados. Tuvimos que comprar un insecticida para limpiar bien. Facil unas 10 arañas encontramos. Es un problema si tenes bebes como mi caso.'
	},
	{
		id: 'booking-4232033d466e4b39',
		author: 'Sergio',
		rating: 10,
		date: '06/05/2025',
		timestamp: 1746494877000,
		title: 'Hermosa estadía',
		positive: 'El entorno con mucha vegetación .',
		negative: 'Nada que me disguste'
	},
	{
		id: 'booking-c7afbe0b80d8926a',
		author: 'Yvonne',
		rating: 10,
		date: '23/04/2025',
		timestamp: 1745416392000,
		positive: 'Excelente. Super amables. Volveremos!'
	},
	{
		id: 'booking-bdbadc1843cfdd00',
		author: 'Nadia',
		rating: 10,
		date: '03/02/2025',
		timestamp: 1738599122000,
		positive: 'Todo!! Por eso prolongamos la estadía 🥹🎄'
	},
	{
		id: 'booking-813ba22f58337fca',
		author: 'Nadia',
		rating: 10,
		date: '03/02/2025',
		timestamp: 1738599054000,
		positive:
			'La calidez y confort, el dulce casero de cortesía con café.... La buena predisposición y respeto .... Gustavo un excelente anfitrión muy felices y con ganas de volver'
	},
	{
		id: 'booking-c978ce875646d46b',
		author: 'Antieco',
		rating: 10,
		date: '28/01/2025',
		timestamp: 1738026414000,
		positive: 'La cabaña era justa para mí familia. Somos 6. Y anduvimos de 10',
		negative: 'Y por ahí que faltaba como para lavar ropa. Pero después todo de 10'
	},
	{
		id: 'booking-360274e6a93a8b28',
		author: 'Cristina',
		rating: 8,
		date: '20/01/2025',
		timestamp: 1737405217000,
		positive: 'La ubicación y la vista.',
		negative: 'El colchón no era muy cómodo.'
	},
	{
		id: 'booking-e9b64668935c473c',
		author: 'Horacio',
		rating: 9,
		date: '20/01/2025',
		timestamp: 1737404314000,
		positive: 'La ubicación y la atención. Nos recibieron muy bien.',
		negative: 'Son un poquito oscuras y el piso de arriba hace mucho ruido.'
	},
	{
		id: 'booking-9a4187efe2467907',
		author: 'Otey',
		rating: 8,
		date: '20/01/2025',
		timestamp: 1737370715000,
		title: 'Hermosa semana en Lago Puelo',
		positive:
			'Me gusto la ubicación. El jardín es muy bonito, me encanto poder desayunar afuera casi todos los días! Y el dueño nos dejó de cortesía dulces  caseros e infusiones para el desayuno.',
		negative:
			'Los espacios de cocina y comedor muy chiquitos para 7 huéspedes,  podrían haber sido más amplios pero estuvo bien.'
	},
	{
		id: 'booking-3c8d0a4d1c58d5b8',
		author: 'Daniela',
		rating: 10,
		date: '10/12/2024',
		timestamp: 1733836299000,
		positive:
			'El anfitrión muy amable, buena ubicación, la cabaña amplia y cómoda, con todo lo necesario, estaban limpias. Súper recomendable.'
	},
	{
		id: 'booking-0fff222a9f27111b',
		author: 'Luis',
		rating: 10,
		date: '27/11/2024',
		timestamp: 1732724720000,
		title: 'excelente estadía',
		positive:
			'Ubicación espectacular, a cuatro cuadras de las avenidas principales. muchas paz y tranquilidad'
	},
	{
		id: 'booking-07dbb313ca75a675',
		author: 'Valeria',
		rating: 10,
		date: '17/10/2024',
		timestamp: 1729185427000,
		title: 'Muy buena',
		positive: 'Excelente las instalaciones de la cabaña.'
	},
	{
		id: 'booking-e3881641aa5cda66',
		author: 'Alejandra',
		rating: 10,
		date: '15/10/2024',
		timestamp: 1728952773000,
		title: 'Excepcional.',
		positive:
			'Las instalaciones, la calefacción, las camas. cocina. todo muy limpio ordenado. tenía todo para cocinar.Lugar tranquilo , y al ser cabaña no compartía con otras personas.',
		negative: 'no tengo nada para decir'
	},
	{
		id: 'booking-eedd6a91ab66f772',
		author: 'Célia',
		rating: 10,
		date: '09/03/2024',
		timestamp: 1710022043000,
		positive: 'Le côté atypique de la cabaña, l’accueil et la propreté du lieu',
		negative: 'Rien'
	},
	{
		id: 'booking-4af036bc36fbb302',
		author: 'Amalia',
		rating: 10,
		date: '20/02/2024',
		timestamp: 1708432615000,
		positive: 'Muy limpia y bien equipada'
	},
	{
		id: 'booking-5006eb8919fe1169',
		author: 'Chisenhall',
		rating: 10,
		date: '09/02/2024',
		timestamp: 1707476148000,
		positive: 'Beautiful cabin and exceptionally clean compared to other older cabins we’ve rented.'
	},
	{
		id: 'booking-8a75722fec893aa1',
		author: 'Facundo',
		rating: 10,
		date: '08/02/2024',
		timestamp: 1707356179000,
		positive: 'Excelente todo! Súper confortante la estadía'
	},
	{
		id: 'booking-908f2689a3b25d14',
		author: 'Aldana',
		rating: 8,
		date: '04/02/2024',
		timestamp: 1707070893000,
		title: 'Limpio y ordenado, muy amables',
		positive: 'Hermosa propiedad con estacionamiento y privacidad'
	},
	{
		id: 'booking-6a784f7864c37701',
		author: 'Malén',
		rating: 10,
		date: '01/02/2024',
		timestamp: 1706795051000,
		title: 'Perfecta',
		positive:
			'Excelente estadía. La cabaña está súper equipada, ofrece un desayuno con dulce casero, tiene un patio muy hermoso con frutales. Gustavo fue muy amable y servicial. Recomiendo!'
	},
	{
		id: 'booking-0d13c9addb61d3ac',
		author: 'Evelyn',
		rating: 10,
		date: '29/01/2024',
		timestamp: 1706531510000,
		title:
			'Nos encanto todo estar afuera sentados bajo los árboles y ver su entorno es maravilloso',
		positive: 'Hermoso lugar, tranquilidad, amable el dueño, lo mejor te reciben con mascotas.'
	},
	{
		id: 'booking-3b36ff0214f7a02c',
		author: 'Cecilia',
		rating: 10,
		date: '23/01/2024',
		timestamp: 1706012212000,
		title: 'Sin dudas, volvería.',
		positive:
			'La tranquilidad del lugar y el trato del dueño hacia nosotros. Además nos dejaron para el desayuno mermelada artesanal.',
		negative:
			'Nosotros fuimos con vehículo y no fue un problema. Pero medio complicado manejarse a pie, ya que estaba un poco alejado del lago o centro.'
	},
	{
		id: 'booking-0ec57dbb679fdee2',
		author: 'Emilia',
		rating: 10,
		date: '11/01/2024',
		timestamp: 1704937913000,
		title: 'Excelente',
		positive: 'La comodidad de la cabaña'
	}
];

export const bookingReviewsSummary = {
	rating: 9.6,
	reviews_count: 50,
	url: BOOKING_REVIEWS_URL
} as const;

export const bookingReviews: Review[] = rawBookingReviews.map((review) => ({
	id: review.id,
	source: 'booking',
	autor_name: review.author,
	autor_image: null,
	review_text: review.positive ?? review.title ?? review.negative ?? '',
	review_title: review.title ?? null,
	review_positive: review.positive ?? null,
	review_negative: review.negative ?? null,
	review_link: BOOKING_REVIEWS_URL,
	review_rating: String(review.rating),
	review_date: review.date,
	review_timestamp: review.timestamp,
	response: review.reply ? { text: review.reply, date: '' } : null
}));
