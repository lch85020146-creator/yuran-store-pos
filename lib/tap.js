// 터치 + 마우스 동시 지원. 터치에서는 touchend 후 합성 click 차단.
export function tap(fn) {
  return {
    onTouchEnd: function (e) {
      if (e.cancelable) e.preventDefault();
      fn(e);
    },
    onMouseUp: function (e) {
      fn(e);
    }
  };
}
