import Navbar from "../components/Navbar";
import { useSiteContent, getSiteImageUrl } from "../../hooks/useSiteContent";
import { useShows, formatShowDate } from "../../hooks/useShows";

function Shows() {
  // Fetch website content
  const { siteContent, loading, error } = useSiteContent();

  // Fetch up to 5 published upcoming shows
  const {
    shows: upcomingShows,
    loading: showsLoading,
    error: showsError,
  } = useShows(5);

  // Keep conditional returns AFTER all hooks
  if (loading) return <p>Loading...</p>;
  if (error) return <p>Unable to load site content.</p>;
  if (!siteContent) return <p>Site content not found.</p>;

  // Website content
  const showsHeading = siteContent.shws_text_header;
  const showsBody = siteContent.shws_text_body;
  const showsTag = siteContent.shws_tagline;
  const bandImage = getSiteImageUrl(siteContent.band_img_SHWS);

  // Convert Supabase records into the format used by this page
  const showListings = upcomingShows.map((show) => ({
    id: String(show.id),
    date: formatShowDate(show.date),
    venue: show.venue,
    city: `${show.city}, ${show.state}`.toUpperCase(),
    ticketUrl: show.ticket_url,
  }));

  return (
    <main className="show-page">
      {/* TOP DARK COLLAGE HERO + TORN SHOWS CARD */}
      <section className="show-hero" aria-labelledby="shows-page-heading">
        <Navbar />

        <div className="about-hero-distress" aria-hidden="true" />
        <div className="about-hero-orchid-glow" aria-hidden="true" />
        <div className="photocopy-grain about-hero-grain" aria-hidden="true" />

        {/* Top-left botanical orchid against dark #111010 backdrop */}
        <div className="show-orchid-top-left" aria-hidden="true">
          <img src="/media/orchid_01.png" alt="" />
        </div>

        <div className="show-hero-inner">
          <header className="show-header">
            <h1 id="shows-page-heading" className="show-title">
              Shows
            </h1>
            <div className="show-subtitle-wrap">
              <span className="show-subtitle-rule" aria-hidden="true" />
              <p className="show-subtitle">{showsTag}</p>
              <span className="show-subtitle-rule" aria-hidden="true" />
            </div>
          </header>

          {/* Central torn parchment shows card */}
          <div className="show-sheet-card">
            <div className="show-sheet-bg-wrap" aria-hidden="true">
              <img
                src="/media/text-tear_v2.png"
                alt=""
                className="show-sheet-bg-img"
              />
            </div>

            <div className="show-track-list" role="list">
              {showsLoading ? (
                <p>Loading upcoming shows...</p>
              ) : showsError ? (
                <p>Unable to load upcoming shows.</p>
              ) : showListings.length > 0 ? (
                showListings.map((show) => (
                  <article
                    key={show.id}
                    className="show-track-row"
                    role="listitem"
                  >
                    <div className="show-track-meta">{show.date}</div>

                    <div className="show-track-divider" aria-hidden="true" />

                    <div className="show-track-info">
                      <h2 className="show-track-title">{show.venue}</h2>

                      <span className="show-track-release">{show.city}</span>
                    </div>

                    {show.ticketUrl ? (
                      <a
                        href={show.ticketUrl}
                        className="show-listen-btn"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        GET TICKETS <span aria-hidden="true">→</span>
                      </a>
                    ) : (
                      <span className="show-listen-btn">DETAILS SOON</span>
                    )}
                  </article>
                ))
              ) : (
                <p>No upcoming shows announced yet.</p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* WAVE DIVIDER (waves-continuous.png overlapping the bottom of the parchment card) */}
      <div className="about-waves-band show-waves-band" aria-hidden="true">
        <div className="about-waves-strip" />
      </div>

      {/* BOTTOM DARK COLLAGE: Taped band_03 Photocard + Updates Note + Orchid */}
      <footer
        className="show-bottom-collage"
        aria-label="Show updates and social links"
      >
        <div className="about-hero-distress" aria-hidden="true" />
        <div className="photocopy-grain about-hero-grain" aria-hidden="true" />

        <div className="show-bottom-grid">
          {/* Left: band_03.JPG layered inside taped-frame.png */}
          <div className="show-taped-wrap">
            <figure className="taped-frame-box show-taped-frame">
              <div className="taped-photo-window show-taped-window">
                <img
                  src={bandImage}
                  alt=""
                  className="show-band-backdrop"
                  aria-hidden="true"
                />
                <img
                  src={bandImage}
                  alt="Letters band members performing"
                  className="taped-band-img show-band-img"
                />
                <div
                  className="photocopy-grain absolute inset-0 z-[3]"
                  aria-hidden="true"
                />
              </div>
              <img
                src="/media/taped-frame.png"
                alt=""
                className="taped-shell-img"
              />
            </figure>
          </div>

          {/* Right: Torn note card + social icons + foreground orchid */}
          <div className="show-note-cluster">
            <article className="show-note-card">
              <div className="show-note-bg-wrap" aria-hidden="true">
                <img
                  src="/media/text-tear_v2.png"
                  alt=""
                  className="show-note-bg-img"
                />
              </div>

              <div className="show-note-content">
                <h2 className="show-note-heading">{showsHeading}</h2>
                <span className="show-note-rule" aria-hidden="true" />
                <p className="show-note-body">{showsBody}</p>

                <div className="show-note-socials" aria-label="Social links">
                  <a
                    href="https://instagram.com"
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Instagram"
                    className="show-note-social-link"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      width="19"
                      height="19"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
                      <circle cx="12" cy="12" r="4.2" />
                      <circle
                        cx="17.5"
                        cy="6.5"
                        r="0.9"
                        fill="currentColor"
                        stroke="none"
                      />
                    </svg>
                  </a>

                  <a
                    href="https://open.spotify.com"
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Spotify"
                    className="show-note-social-link"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      width="19"
                      height="19"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm4.586 14.424a.623.623 0 0 1-.857.207c-2.348-1.435-5.304-1.76-8.785-.964a.623.623 0 1 1-.277-1.215c3.809-.87 7.076-.496 9.712 1.115a.623.623 0 0 1 .207.857zm1.224-2.722a.779.779 0 0 1-1.071.257c-2.687-1.652-6.785-2.13-9.965-1.165a.78.78 0 0 1-.452-1.492c3.632-1.102 8.147-.568 11.233 1.329a.78.78 0 0 1 .255 1.071zm.105-2.835c-3.223-1.914-8.54-2.09-11.617-1.156a.935.935 0 1 1-.543-1.79c3.532-1.072 9.404-.865 13.115 1.338a.935.935 0 0 1-.955 1.608z" />
                    </svg>
                  </a>

                  <a
                    href="https://youtube.com"
                    target="_blank"
                    rel="noreferrer"
                    aria-label="YouTube"
                    className="show-note-social-link"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      width="20"
                      height="20"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M21.58 7.19a2.75 2.75 0 0 0-1.94-1.94C17.93 4.78 12 4.78 12 4.78s-5.93 0-7.64.47a2.75 2.75 0 0 0-1.94 1.94A28.8 28.8 0 0 0 2 12a28.8 28.8 0 0 0 .42 4.81 2.75 2.75 0 0 0 1.94 1.94c1.71.47 7.64.47 7.64.47s5.93 0 7.64-.47a2.75 2.75 0 0 0 1.94-1.94A28.8 28.8 0 0 0 22 12a28.8 28.8 0 0 0-.42-4.81zM10 15.1V8.9L15.4 12 10 15.1z" />
                    </svg>
                  </a>
                </div>
              </div>
            </article>

            {/* Bottom-right botanical orchid against dark #111010 backdrop */}
            <div className="show-orchid-bottom-right" aria-hidden="true">
              <img src="/media/orchid_02.png" alt="" />
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}

export default Shows;
