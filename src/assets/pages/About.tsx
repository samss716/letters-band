import { useState, type CSSProperties } from "react";
import Navbar from "../components/Navbar";
import OrchidBloom from "../components/OrchidBloom";
import { useSiteContent, getSiteImageUrl } from "../../hooks/useSiteContent";

interface MemberProfile {
  id: string;
  name: string;
  role: string;
  photo: string;
  objectPosition: string;
  tiltDeg: number;
}

const BAND_MEMBERS: MemberProfile[] = [
  {
    id: "member-lana",
    name: "Lana",
    role: "Vocals",
    photo: "/media/mem_lana.JPG",
    objectPosition: "center 38%",
    tiltDeg: -3.5,
  },
  {
    id: "member-jon",
    name: "Jon",
    role: "Guitar",
    photo: "/media/mem_jon.JPG",
    objectPosition: "center 22%",
    tiltDeg: 2.5,
  },
  {
    id: "member-guitar",
    name: "Lane",
    role: "Bass",
    photo: "/media/mem_lane.JPG",
    objectPosition: "center 20%",
    tiltDeg: -2,
  },
  {
    id: "member-drums",
    name: "Tobby",
    role: "Drums",
    photo: "/media/mem_tobby.JPG",
    objectPosition: "center 30%",
    tiltDeg: 3,
  },
];

function About() {
  const [activeMemberId, setActiveMemberId] = useState<string | null>(null);

  const { siteContent, loading, error } = useSiteContent();

  if (loading) return <p>Loading...</p>;

  if (error) return <p>Unable to load site content.</p>;

  if (!siteContent) return <p>Site content not found.</p>;

  const aboutHeading = siteContent.abt_text_header;
  const aboutBody = siteContent.abt_text_body;
  const bandImage = getSiteImageUrl(siteContent.band_img_ABT);

  return (
    <main className="about-page">
      {/* TOP HERO COLLAGE: Taped Band Photo + Torn About Note */}
      <section className="about-hero" aria-labelledby="about-heading">
        <Navbar />

        <div className="about-hero-distress" aria-hidden="true" />
        <div className="about-hero-orchid-glow" aria-hidden="true" />
        <div className="photocopy-grain about-hero-grain" aria-hidden="true" />

        {/* Dramatic top-left botanical orchid anchored under navbar */}
        <div className="about-orchid-left" aria-hidden="true">
          <img src="/media/orchid_01.png" alt="" />
        </div>

        <div className="about-hero-grid">
          {/* Left: Trailing orchid stem + band_02.JPG layered inside Group-frame.png */}
          <div className="about-band-cluster">
            <div className="about-orchid-lower-left" aria-hidden="true">
              <img src="/media/orchid_02.png" alt="" />
            </div>

            <figure className="taped-frame-box">
              <div className="taped-photo-window">
                {bandImage && (
                  <img
                    src={bandImage}
                    alt="Letters band members together"
                    className="taped-band-img"
                    onError={() =>
                      console.error("About image failed to load:", bandImage)
                    }
                  />
                )}

                <div
                  className="photocopy-grain absolute inset-0"
                  aria-hidden="true"
                />
              </div>

              <img
                src="/media/Group-frame.png"
                alt=""
                className="taped-shell-img"
              />
            </figure>
          </div>

          {/* Right: Torn parchment About note (text-tear_v2.png) + top-right orchid */}
          <div className="about-note-cluster">
            <article className="about-note-card">
              <div className="about-note-bg-wrap" aria-hidden="true">
                <img
                  src="/media/text-tear_v2.png"
                  alt=""
                  className="about-note-bg-img"
                />
              </div>

              <div className="about-orchid-right" aria-hidden="true">
                <img src="/media/orchid_02.png" alt="" />
              </div>

              <div className="about-note-content">
                <h1 id="about-heading" className="about-note-title">
                  {aboutHeading}
                </h1>

                <div className="about-note-body-wrap">
                  <span className="about-note-rule" aria-hidden="true" />
                  <div className="about-note-copy">
                    <p>{aboutBody}</p>
                  </div>
                </div>

                <a href="#members" className="about-story-link">
                  OUR STORY <span aria-hidden="true">→</span>
                </a>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* WAVE DIVIDER (waves.png stretched/repeated responsively across screen width) */}
      <div className="about-waves-band" aria-hidden="true">
        <div className="about-waves-strip" />
      </div>

      {/* MEMBERS SECTION */}
      <section
        id="members"
        className="about-members-section"
        aria-labelledby="members-heading"
      >
        <div className="about-members-grid">
          <div className="about-members-intro">
            <h2 id="members-heading" className="about-members-heading">
              The people
              <br />
              behind Letters
            </h2>
            <span className="about-members-rule" aria-hidden="true" />
            <p className="about-members-copy">TAGLINE</p>
          </div>

          <div className="about-members-gallery">
            {/* Hand-drawn ink accent marks (left) */}
            <svg
              className="members-burst-accent members-burst-accent--left"
              viewBox="0 0 44 52"
              aria-hidden="true"
            >
              <path
                d="M36 7 L10 15 M38 24 L4 26 M35 41 L11 45"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            </svg>

            <div className="members-frames-row">
              {BAND_MEMBERS.map((member, index) => {
                const isBloomed = activeMemberId === member.id;

                return (
                  <div
                    key={member.id}
                    className={`member-slot${
                      isBloomed ? " member-slot--active" : ""
                    }`}
                    tabIndex={0}
                    onMouseEnter={() => setActiveMemberId(member.id)}
                    onMouseLeave={() =>
                      setActiveMemberId((curr) =>
                        curr === member.id ? null : curr,
                      )
                    }
                    onFocus={() => setActiveMemberId(member.id)}
                    onBlur={() =>
                      setActiveMemberId((curr) =>
                        curr === member.id ? null : curr,
                      )
                    }
                    onClick={() =>
                      setActiveMemberId((curr) =>
                        curr === member.id ? null : member.id,
                      )
                    }
                    aria-label={`${member.name} — ${member.role}`}
                  >
                    {/* Procedural orchid bud above each frame; blooms & reveals name on hover */}
                    <div className="member-orchid-stage">
                      <OrchidBloom
                        bloomed={isBloomed}
                        seed={0.17 + index * 0.29}
                      />
                      <div
                        className="member-bloom-label"
                        aria-hidden={!isBloomed}
                      >
                        <span className="member-bloom-name">{member.name}</span>
                      </div>
                    </div>

                    <figure
                      className="member-frame-card"
                      style={
                        {
                          "--member-tilt": `${member.tiltDeg}deg`,
                        } as CSSProperties
                      }
                    >
                      <div className="member-photo-window">
                        <img
                          src={member.photo}
                          alt={`${member.name} — ${member.role}`}
                          className="member-photo-img"
                          style={{ objectPosition: member.objectPosition }}
                        />
                        <div
                          className="photocopy-grain absolute inset-0"
                          aria-hidden="true"
                        />
                      </div>

                      <img
                        src="/media/membr-frame_v2.png"
                        alt=""
                        className="member-frame-shell"
                      />
                    </figure>
                  </div>
                );
              })}
            </div>

            {/* Hand-drawn ink accent marks (right) */}
            <svg
              className="members-burst-accent members-burst-accent--right"
              viewBox="0 0 44 52"
              aria-hidden="true"
            >
              <path
                d="M8 7 L34 15 M6 24 L40 26 M9 41 L33 45"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>
      </section>
    </main>
  );
}

export default About;
