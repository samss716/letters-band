import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import ShowCard, { type ShowItem } from "../components/ShowCard";
import { useSiteContent, getSiteImageUrl } from "../../hooks/useSiteContent";
import { useShows, formatShowDate } from "../../hooks/useShows";

/* mock data
const UPCOMING_SHOWS: ShowItem[] = [
  {
    id: "show-1",
    date: "DEC. 6, 2026",
    venue: "Austin",
    city: "Austin, TX",
    ticketUrl: "#shows",
  },
  {
    id: "show-2",
    date: "JAN. 08, 2027",
    venue: "Lou's",
    city: "Denton, TX",
    ticketUrl: "#shows",
  },
  {
    id: "show-3",
    date: "JAN. 24, 2027",
    venue: "---",
    city: "Burleson, TX",
    ticketUrl: "#shows",
  },
]; */

function Home() {
  //show data from hook
  const {
    shows: upcomingShows,
    loading: showsLoading,
    error: showsError,
  } = useShows(3);

  //site content
  const { siteContent, loading, error } = useSiteContent();

  if (loading) return <p>Loading...</p>;
  if (error) return <p>Unable to load site content.</p>;
  if (!siteContent) return <p>Site content not found.</p>;

  const heroImage = getSiteImageUrl(siteContent.hero_image);
  const bottomBandImage = getSiteImageUrl(siteContent.band_img_HP);

  //databse into ShowCard format
  const homepageShows: ShowItem[] = upcomingShows.map((show) => ({
    id: String(show.id),
    date: formatShowDate(show.date),
    venue: show.venue,
    city: `${show.city}, ${show.state}`,
    ticketUrl: show.ticket_url || "#shows",
  }));

  return (
    <main>
      {/* Continuous paper sheet containing Hero + Upcoming Shows with torn bottom edge */}
      <div className="shows-torn-wrapper">
        <div className="paper-band">
          {/* HERO */}
          <section className="hero" aria-label="Hero">
            <Navbar />

            {/* Singer photograph on the right */}
            <div className="hero-photo">
              {heroImage && (
                <img src={heroImage} alt="Letters performing live" />
              )}
            </div>

            {/* Subtle distressed film/paper texture overlay */}
            <div className="hero-distress" aria-hidden="true" />
            <div className="photocopy-grain hero-grain" aria-hidden="true" />

            {/* Combined inverted Letters logo + orchids replacing left orchids & hero text */}
            <div className="hero-logo-wrap">
              <h1 className="sr-only">Letters — Fairytale Emo</h1>
              <img
                src="/media/letters-logo-inverted.png"
                alt="Letters — Denton, TX, Est. 2026"
                className="hero-logo-inverted"
              />
            </div>
          </section>

          {/* UPCOMING SHOWS */}
          <section
            id="shows"
            className="shows-section"
            aria-labelledby="shows-heading"
          >
            <div className="shows-heading-wrap">
              <span className="shows-heading-rule" aria-hidden="true" />

              <h2 id="shows-heading" className="shows-heading">
                Upcoming Shows
              </h2>

              <span className="shows-heading-rule" aria-hidden="true" />
            </div>

            <div className="shows-list">
              {showsLoading ? (
                <p>Loading upcoming shows...</p>
              ) : showsError ? (
                <p>Unable to load upcoming shows.</p>
              ) : homepageShows.length > 0 ? (
                homepageShows.map((show) => (
                  <ShowCard key={show.id} show={show} />
                ))
              ) : (
                <p>No upcoming shows announced yet.</p>
              )}
            </div>
          </section>
        </div>
      </div>

      {/* BOTTOM WATER, LACE, LETTERS STACK & POLAROID COLLAGE */}
      <footer
        id="about"
        className="ocean-collage-section"
        aria-labelledby="letter-heading"
      >
        {/* Water image + purple/orchid top-left gradient wash + photocopy grain */}
        <div className="ocean-water-layer" aria-hidden="true" />
        <div className="ocean-purple-wash" aria-hidden="true" />
        <div className="ocean-mist-overlay" aria-hidden="true" />
        <div className="photocopy-grain ocean-grain" aria-hidden="true" />

        {/* Darker blended lace along bottom-left and extending into bottom-center */}
        <div className="collage-lace-corner" aria-hidden="true">
          <img src="/media/lace.png" alt="" />
        </div>
        <div className="collage-lace-bottom-center" aria-hidden="true">
          <img src="/media/lace.png" alt="" />
        </div>

        {/* Top-right botanical orchid above the Polaroid */}
        <div className="collage-orchid-top-right" aria-hidden="true">
          <img src="/media/orchid_01.png" alt="" />
        </div>

        <div className="ocean-collage-grid">
          {/* Left-to-center: letters-stack.png behind larger central orchid */}
          <div className="parchment-cluster">
            <div className="letters-stack-wrap" aria-hidden="true">
              <img
                src="/media/letters-stack.png"
                alt=""
                className="letters-stack-img"
              />
            </div>

            <div className="collage-orchid-accent" aria-hidden="true">
              <img src="/media/orchid_02.png" alt="" />
            </div>
          </div>

          {/* Right: text-tear.png letter card + overlapping color Polaroid */}
          <div className="letter-polaroid-cluster">
            <article className="torn-letter-card">
              <div className="torn-letter-bg-wrap" aria-hidden="true">
                <img
                  src="/media/text-tear_v2.png"
                  alt=""
                  className="torn-letter-bg-img"
                />
              </div>

              <div className="torn-letter-content">
                <h2 id="letter-heading" className="letter-card-heading">
                  {siteContent.hp_text_header}
                </h2>

                <p className="letter-card-body">{siteContent.hp_text_body}</p>

                <Link to="/about" className="letter-learn-more">
                  LEARN MORE <span aria-hidden="true">→</span>
                </Link>
              </div>
            </article>

            <figure className="polaroid-frame-box">
              <div className="polaroid-photo-window">
                <img
                  src={bottomBandImage}
                  alt="Letters band portrait"
                  className="polaroid-band-img"
                />
              </div>
              <img
                src="/media/polaroid.png"
                alt=""
                className="polaroid-shell-img"
              />
            </figure>
          </div>
        </div>

        {/* Subtle edge-blending vignette uniting all collage layers */}
        <div className="collage-unify-vignette" aria-hidden="true" />
      </footer>
    </main>
  );
}

export default Home;
