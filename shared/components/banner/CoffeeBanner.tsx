import React, {useReducer} from "react";
import "./Banner.css";

const CoffeeBanner = () => {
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
          Please consider donating: <a className="banner-link" target="_blank"
                                       href="https://www.buymeacoffee.com/veiset"
                                       rel="noreferrer">donate</a> to help out with server costs. Thank you!
        </p>
      </div>
      <div>
        <span onClick={dismissBanner} className="close-banner">&lt;close&gt;</span>
      </div>
    </div>
  );
};

export default CoffeeBanner;
