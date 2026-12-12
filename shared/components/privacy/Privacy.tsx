import "./Privacy.css";

const SITES = {
  "poe.re": {game: "Path of Exile", lastUpdated: "12 December 2026", poecdnImages: true},
  "poe2.re": {game: "Path of Exile 2", lastUpdated: "12 December 2026", poecdnImages: false},
};

export function Privacy({site}: {site: keyof typeof SITES}) {
  const {game, lastUpdated, poecdnImages} = SITES[site];
  return (
    <div className="privacy-page">
      <h1>Privacy policy</h1>
      <p className="privacy-updated">Last updated: {lastUpdated}</p>

      <p>
        {site} is a free tool that generates search strings for {game}. It has no
        accounts and no login. This policy explains what is collected when you use the site.
      </p>

      <h2>Stored on your device</h2>
      <p>
        Your profiles, favorites and page settings are saved in your browser's local storage.
        They stay on your device, are never sent to us, and are removed if you clear your
        browser data for this site.
      </p>

      <h2>Links to other sites</h2>
      <p>
        The site links out to the official Path of Exile trade site, GitHub, Discord and Buy Me a
        Coffee. Those services have their own privacy policies and this one does not cover them.
      </p>
      {poecdnImages && (
        <p>
          Some pages show item images loaded from web.poecdn.com, the official Path of Exile image
          server, which receives your IP address and browser details when they load.
        </p>
      )}

      <h2>Children</h2>
      <p>
        The site is not directed at children under 13, and we do not knowingly collect personal
        information from them.
      </p>

      <h2>Changes</h2>
      <p>
        This policy may be updated as the site changes. The date at the top always reflects the
        current version.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about this policy can be raised on our{" "}
        <a href="https://discord.gg/T8BzKnatY6" target="_blank" rel="noopener noreferrer">Discord server</a>{" "}
        or as an issue on{" "}
        <a href="https://github.com/veiset/poe.re/issues" target="_blank" rel="noopener noreferrer">GitHub</a>.
      </p>
    </div>
  );
}

export default Privacy;
