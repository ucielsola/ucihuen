import { AIRBNB_URL } from '../config';
import type { Review } from '../services/reviews';

interface RawAirbnbReview {
	id: string;
	author: string;
	rating: number;
	date: string;
	timestamp: number;
	text: string;
	reply?: string;
	replyDate?: string;
}

const rawAirbnbReviews: RawAirbnbReview[] = [
	{
		id: 'airbnb-U3RheUxpc3RpbmdSZXZpZXc6MTgxNTE3NTA2MTA1NTU0MjIyOA==',
		author: 'Facundo Tobias',
		rating: 5,
		date: '09/11/2026',
		timestamp: 1794222529438,
		text: 'Muy lindo lugar con todo lo que anunciaba, Tavo muy buen anfitrión muy predispuesto, nos dió recomendaciones para senderos y caminatas siempre atento por si necesitábamos algo'
	},
	{
		id: 'airbnb-U3RheUxpc3RpbmdSZXZpZXc6MTgxMzA5NjI2NzU2Mjc3Nzc0Ng==',
		author: 'Guillermo',
		rating: 5,
		date: '06/11/2026',
		timestamp: 1793974717943,
		text: 'Excelente y recomendable experiencia !! Muchos detalles que hacen la estadía más cómoda y placentera !!'
	},
	{
		id: 'airbnb-U3RheUxpc3RpbmdSZXZpZXc6MTYwNDQ1ODAyNjM0MjQ5OTkwMw==',
		author: 'Brian',
		rating: 5,
		date: '22/01/2026',
		timestamp: 1769103101434,
		text: "This is a great little house on Tavo's property.  Not far from the commercial area of Lago Puelo.  Really private and charming little house. Very very comfortable.  One of my favorite places we have stayed in Patagonia. Tavo is an excellent person.  We will be back!"
	},
	{
		id: 'airbnb-U3RheUxpc3RpbmdSZXZpZXc6MTU5NzI1Njg5MzQ1NjgzNTYzNw==',
		author: 'Brian',
		rating: 5,
		date: '12/01/2026',
		timestamp: 1768244659499,
		text: 'Wonderful little paradise with Gustavo. We loved it. Will return ASAP.'
	},
	{
		id: 'airbnb-U3RheUxpc3RpbmdSZXZpZXc6MTU5NjU0NjA2NzMxNjQ0MTQwMw==',
		author: 'Maggy',
		rating: 5,
		date: '11/01/2026',
		timestamp: 1768159922419,
		text: 'Nos quedamos con Gustavo...\nMuy amable y cordial\nNos dio reseñas sobre que conocer \nSe tomo su tiempo para explicarnos todo...\nUn dia se cayo el Internet y nos presto la suya personal \nTenia de todo lo que se necesita \nToallas limpias y mas de lo que esperabamos\nMuy gentil\nDoy gracias por tener un espejo asi\nPor que me senti como en casa\nTiene una inmensa tv que nos encanto\nCon todos los canales y plataformas\nNo tiene living...para que se sepa\nTiene un buen entorno con naturaleza.\nDoy las gracias Gustavo\nExcelente en todo\nMuchas gracias ♥️'
	},
	{
		id: 'airbnb-U3RheUxpc3RpbmdSZXZpZXc6MTU5NTA3MDI3MTczODIwODkwMw==',
		author: 'John',
		rating: 5,
		date: '09/01/2026',
		timestamp: 1767983993877,
		text: 'a wonderful spot close to lago Puelo national park. Tavo is a super helpful host, met us on the road, and his spot is lovely, tranquil.  highly recommend.',
		reply:
			'Excelentes huéspedes\nDejaron la cabaña limpia y ordenada\nSerán bienvenidos cuando gusten\nLos recomiendo a otros anfitriones',
		replyDate: '10/01/2026'
	},
	{
		id: 'airbnb-U3RheUxpc3RpbmdSZXZpZXc6MTQ0MzU5MjY3MTk0NTMwOTAwMA==',
		author: 'Sergio',
		rating: 5,
		date: '14/06/2025',
		timestamp: 1749926456823,
		text: 'todo espectacular muy buena atención recomiendo totalmente'
	},
	{
		id: 'airbnb-U3RheUxpc3RpbmdSZXZpZXc6MTQwODA1OTc2MTM5OTc4ODMzMg==',
		author: 'Antonio',
		rating: 5,
		date: '26/04/2025',
		timestamp: 1745690603801,
		text: 'excelente cabaña, pequeña y acogedora'
	},
	{
		id: 'airbnb-U3RheUxpc3RpbmdSZXZpZXc6MTM0NTAyNTk4MDUyODMzNjQwNA==',
		author: 'Sebastian',
		rating: 5,
		date: '29/01/2025',
		timestamp: 1738176391566,
		text: 'Tavo war ein sehr netter Gastgeber. Die Unterkunft liegt ruhig und schön und man kann herrlich im Garten grillen.'
	},
	{
		id: 'airbnb-U3RheUxpc3RpbmdSZXZpZXc6MTMyODMzMjAxNTEwMzc4NTk0OA==',
		author: 'Federico',
		rating: 5,
		date: '06/01/2025',
		timestamp: 1736186315808,
		text: 'Excelente lugar para descansar'
	}
];

export const airbnbReviewsSummary = {
	rating: 5,
	reviews_count: 10,
	url: AIRBNB_URL
} as const;

export const airbnbReviews: Review[] = rawAirbnbReviews.map((review) => ({
	id: review.id,
	source: 'airbnb',
	autor_name: review.author,
	autor_image: null,
	review_text: review.text,
	review_link: AIRBNB_URL,
	review_rating: String(review.rating),
	review_date: review.date,
	review_timestamp: review.timestamp,
	response: review.reply ? { text: review.reply, date: review.replyDate ?? '' } : null
}));
