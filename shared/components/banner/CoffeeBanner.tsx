import React, {useReducer} from "react";
import "./Banner.css";

const CoffeeBanner = ({site}: {site: string}) => {
  const currentBannerId = "banner05";

  const dismissedBanner = localStorage.getItem(currentBannerId);
  const [, forceUpdate] = useReducer((x: number) => x + 1, 0);

  const dismissBanner = () => {
    localStorage.setItem(currentBannerId, "clicked");
    forceUpdate();
  };

  if (dismissedBanner) return <></>;

  return (
    <div className="coffee-banner">
      <div className="full-size banner-content">
        <p className="banner-text banner-text-big">
          Enjoying {site}? <a className="banner-link" target="_blank"
                              href="https://www.buymeacoffee.com/veiset"
                              rel="noreferrer">Buy me a coffee</a> to help keep the servers running. Thank you!
        </p>
      </div>
      <div>
        <span onClick={dismissBanner} className="close-banner">&lt;close&gt;</span>
      </div>
    </div>
  );
};

export default CoffeeBanner;
