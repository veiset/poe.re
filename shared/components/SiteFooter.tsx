import {Link} from "react-router-dom";
import "./SiteFooter.css";

export const SiteFooter = () => (
  <footer className="site-footer">
    <Link className="site-footer-link" to="/privacy">Privacy policy</Link>
  </footer>
);

export default SiteFooter;
