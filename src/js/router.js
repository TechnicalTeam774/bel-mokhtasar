// A small stack router. The four tabs are roots; every other screen is pushed
// on top, so the hardware back button walks back one screen at a time, then to
// Home, and only then lets the app close.

export const TABS = ['home', 'library', 'memories', 'settings'];

export function createRouter({ views, el, ctx, onChange = () => {} }) {
  let stack = [{ name: 'home', params: {} }];
  let mounted = null;

  const current = () => stack[stack.length - 1];

  function render() {
    if (mounted && mounted.destroy) {
      try {
        mounted.destroy();
      } catch (e) {
        console.error(e);
      }
    }
    mounted = null;
    const { name, params } = current();
    const view = views[name];
    // Each screen gets a fresh container, so the listeners it adds go away with
    // it instead of piling up on #view and firing for screens already closed.
    const host = document.createElement('div');
    host.className = 'view-host';
    el.replaceChildren(host);
    el.scrollTop = 0;
    window.scrollTo(0, 0);
    mounted = view.mount(host, ctx, params) || null;
    onChange({ name, params, view, depth: stack.length });
  }

  return {
    current,
    depth: () => stack.length,
    go(name, params = {}) {
      if (!views[name]) throw new Error(`Unknown view: ${name}`);
      if (TABS.includes(name)) stack = [{ name, params }];
      else stack.push({ name, params });
      render();
    },
    replace(name, params = {}) {
      stack[stack.length - 1] = { name, params };
      render();
    },
    // Returns false only when already on Home with nothing to close.
    back() {
      if (mounted && typeof mounted.back === 'function' && mounted.back() === true) return true;
      if (stack.length > 1) {
        stack.pop();
        render();
        return true;
      }
      if (current().name !== 'home') {
        stack = [{ name: 'home', params: {} }];
        render();
        return true;
      }
      return false;
    },
    // Leaves the screen even if it would normally ask first (used after a confirm).
    pop() {
      if (stack.length > 1) {
        stack.pop();
        render();
      }
    },
    refresh: render,
  };
}
