interface ICloseIconSearchProps {
  style?: React.CSSProperties;
  width: number;
  height: number;
  onClick?: React.MouseEventHandler<SVGSVGElement>;
  className?: string;
}

const GCloseIcon = (props: ICloseIconSearchProps) => {
  const { width, height, style, onClick, className } = props;

  const PATH_D =
    'M13.2436 3.69672C13.5365 3.40383 14.0114 3.40382 14.3043 3.69672' +
    'C14.5972 3.98961 14.5972 4.46449 14.3043 4.75738L10.0616 9.00006' +
    'L14.3043 13.2427C14.5972 13.5355 14.5972 14.0104 14.3043 14.3033' +
    'C14.0114 14.5962 13.5365 14.5962 13.2436 14.3033L9.00096 10.0607' +
    'L4.75837 14.3033Z';

  return (
    <svg
      width={width}
      height={height}
      style={style}
      onClick={onClick}
      className={className}
      viewBox='0 0 18 18'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
    >
      <path d={PATH_D} />
    </svg>
  );
};

export default GCloseIcon;
