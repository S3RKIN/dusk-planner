/** Маленькі піксельні іконки 8×8, щоб не тягнути бібліотеку іконок. */
type P = { size?: number };
const Svg = ({ size = 18, d }: P & { d: string }) => (
  <svg width={size} height={size} viewBox="0 0 8 8" shapeRendering="crispEdges" fill="currentColor" aria-hidden>
    <path d={d} />
  </svg>
);

export const IconSun = (p: P) => <Svg {...p} d="M3 0h2v1H3zM1 2h6v1H1zM0 3h8v2H0zM1 5h6v1H1zM3 7h2v1H3z" />;
export const IconTemplate = (p: P) => <Svg {...p} d="M0 0h8v2H0zM0 3h3v5H0zM4 3h4v2H4zM4 6h4v2H4z" />;
export const IconProject = (p: P) => <Svg {...p} d="M0 1h3v1h5v6H0zM1 3v4h6V3z" />;
export const IconPlan = (p: P) => <Svg {...p} d="M0 1h8v7H0zM1 3v4h6V3zM2 0h1v2H2zM5 0h1v2H5z" />;
export const IconChart = (p: P) => <Svg {...p} d="M0 6h2v2H0zM3 3h2v5H3zM6 0h2v8H6z" />;
export const IconPlus = (p: P) => <Svg {...p} d="M3 0h2v3h3v2H5v3H3V5H0V3h3z" />;
export const IconTrash = (p: P) => <Svg {...p} d="M2 0h4v1h2v1H0V1h2zM1 3h6v5H1zM2 4v3h1V4zM5 4v3h1V4z" />;
export const IconLeft = (p: P) => <Svg {...p} d="M4 1h1v1H4zM3 2h1v1H3zM2 3h1v2H2zM3 5h1v1H3zM4 6h1v1H4z" />;
export const IconRight = (p: P) => <Svg {...p} d="M3 1h1v1H3zM4 2h1v1H4zM5 3h1v2H5zM4 5h1v1H4zM3 6h1v1H3z" />;
export const IconArrowToday = (p: P) => <Svg {...p} d="M0 3h5v2H0zM4 1h1v6H4zM5 2h1v4H5zM6 3h1v2H6z" />;
export const IconLogout = (p: P) => <Svg {...p} d="M0 0h5v2H4V1H1v6h3V6h1v2H0zM5 3h1V2h1v1h1v2H7v1H6V5H5V4H3V3z" />;
export const IconClose = (p: P) => <Svg {...p} d="M1 1h1v1H1zM2 2h1v1H2zM3 3h2v2H3zM5 2h1v1H5zM6 1h1v1H6zM2 5h1v1H2zM1 6h1v1H1zM5 5h1v1H5zM6 6h1v1H6z" />;
export const IconChevron = (p: P) => <Svg {...p} d="M2 2h1v1H2zM3 3h1v1H3zM4 4h1v1H4zM3 5h1v1H3zM2 6h1v1H2z" />;
export const IconCalendar = (p: P) => <Svg {...p} d="M0 1h8v7H0zM1 3v4h6V3zM2 0h1v2H2zM5 0h1v2H5zM2 4h2v2H2z" />;
export const IconArchive = (p: P) => <Svg {...p} d="M0 0h8v3H0zM1 3h6v5H1zM3 4v1h2V4z" />;
export const IconPencil = (p: P) => <Svg {...p} d="M5 0h1v1h1v1h1v1H7v1H6v1H5v1H4v1H3v1H0V5h1V4h1V3h1V2h1V1h1zM1 6v1h1V6z" />;
export const IconRepeat = (p: P) => <Svg {...p} d="M1 1h5v1h1v1H6v1H5V3H2v2H1zM6 4h1v3H2v-1H1V5h1v1h1v1h3z" />;
export const IconGear = (p: P) => <Svg {...p} d="M3 0h2v1h1v1h1v1h1v2H7v1H6v1H5v1H3V7H2V6H1V5H0V3h1V2h1V1h1zM3 3v2h2V3z" />;
export const IconDownload = (p: P) => <Svg {...p} d="M3 0h2v4h2v1H6v1H5v1H3V6H2V5H1V4h2zM0 7h8v1H0z" />;
