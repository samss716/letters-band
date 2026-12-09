import Navbar from "../components/Navbar";

function Music() {
  return (
    <main>
      {/* Continuous paper sheet containing Hero + Upcoming Shows with torn bottom edge */}
      <div className="shows-torn-wrapper">
        <div className="paper-band">
          {/* HERO */}
          <section className="music-hero">
            <Navbar />
          </section>
        </div>
      </div>
    </main>
  );
}

export default Music;
