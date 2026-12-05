import { clubbersType } from "@/components/clubbers/fonts";
import "./clubbers.css";

export default function ClubbersLayout({ children }) {
  return <div className={clubbersType}>{children}</div>;
}
