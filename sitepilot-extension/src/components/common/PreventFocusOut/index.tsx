import React, { ReactNode, useEffect, useRef } from 'react';

interface IPreventFocusOutProps {
  children?: ReactNode; // Thêm thuộc tính children với kiểu ReactNode
}

const GPreventFocusOut: React.FC<IPreventFocusOutProps> = ({ children }) => {
  const elementRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const element = elementRef.current;

    if (element) {
      // Định nghĩa hàm ngăn chặn sự kiện focus ra ngoài
      const handleFocusIn = (event: FocusEvent) => {
        if (element && !element.contains(event.target as Node)) {
          event.stopPropagation(); // Ngăn chặn sự kiện tiếp tục
          event.preventDefault(); // Ngăn chặn hành vi mặc định (nếu cần)
        }
      };

      // Thêm sự kiện focusin để ngăn chặn việc focus ra ngoài
      document.addEventListener('focusin', handleFocusIn, true); // true để bắt sự kiện capture

      // Cleanup function để gỡ bỏ sự kiện khi component unmount
      return () => {
        document.removeEventListener('focusin', handleFocusIn, true);
      };
    }

    return undefined;
  }, [elementRef.current]);

  return <div ref={elementRef}>{children}</div>;
};

export default GPreventFocusOut;
