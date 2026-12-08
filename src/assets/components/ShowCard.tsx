export interface ShowItem {
  id: string;
  date: string;
  venue: string;
  city: string;
  ticketUrl: string;
}

interface ShowCardProps {
  show: ShowItem;
}

function ShowCard({ show }: ShowCardProps) {
  return (
    <article className="show-row">
      <time className="show-date">{show.date}</time>
      <span className="show-venue">{show.venue}</span>
      <span className="show-city">{show.city}</span>
      <a href={show.ticketUrl} className="show-ticket-link">
        TICKETS <span aria-hidden="true">→</span>
      </a>
    </article>
  );
}

export default ShowCard;
