// The icons drawn in the Clubbers design.
function Icon({ size = 20, stroke = 1.6, children, ...rest }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} aria-hidden="true" {...rest}>
      {children}
    </svg>
  );
}

export const CompassIcon = (props) => <Icon {...props}><circle cx="12" cy="12" r="9" /><path d="M15.5 8.5l-2 5-5 2 2-5z" /></Icon>;
export const ChatIcon = (props) => <Icon {...props}><path d="M4 5h16v11H9l-5 4z" /></Icon>;
export const HeartIcon = (props) => <Icon {...props}><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></Icon>;
export const PersonIcon = (props) => <Icon {...props}><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></Icon>;
export const UndoIcon = (props) => <Icon size={18} stroke={1.7} {...props}><path d="M9 7L4 12l5 5" /><path d="M4 12h10a6 6 0 0 1 0 12" /></Icon>;
export const CloseIcon = (props) => <Icon size={18} stroke={1.8} {...props}><path d="M6 6l12 12M18 6L6 18" /></Icon>;
export const BackIcon = (props) => <Icon size={18} stroke={1.8} {...props}><path d="M15 6l-6 6 6 6" /></Icon>;
export const ChevronIcon = ({ way = "up", ...props }) => <Icon size={16} stroke={2} {...props}><path d={way === "up" ? "M6 15l6-6 6 6" : "M6 9l6 6 6-6"} /></Icon>;
export const PlayIcon = () => <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4l13 8-13 8z" /></svg>;
export const ViewIcon = (props) => <Icon {...props}><rect x="4" y="4" width="7" height="7" rx="1.5" /><rect x="13" y="4" width="7" height="7" rx="1.5" /><rect x="4" y="13" width="7" height="7" rx="1.5" /><rect x="13" y="13" width="7" height="7" rx="1.5" /></Icon>;
