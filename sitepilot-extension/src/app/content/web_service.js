(function () {
  const originalFocus = HTMLElement.prototype.focus;

  Object.defineProperty(HTMLElement.prototype, 'focus', {
    value: function (...args) {
      // const activeElement = document.activeElement;
      // // Nếu phần tử hiện tại có thuộc tính focus và không phải là phần tử đang được focus
      // if (activeElement && !this.contains(activeElement)) {
      //   console.log('Preventing focus out!');
      //   return () => {}; // Ngăn không cho focus ra ngoài
      // }
      // return originalFocus.apply(this, args);
    },
  });
})();
