/**
 * Keeps React from crashing when something else edits the page under it.
 *
 * Google Translate (and Chrome's built-in translate) swaps text nodes for its
 * own <font> wrappers, and some extensions inject or move nodes. When React
 * later updates that part of the page it asks the browser to remove or insert
 * relative to a node that is no longer where React left it, and the browser
 * throws ("Failed to execute 'removeChild' on 'Node'..." / "'insertBefore'"),
 * which can blank the page. Clarity logged a handful of these.
 *
 * This is the widely used workaround from React issue #11538: when the node
 * isn't where React expects, skip the call and log a warning instead of
 * throwing. Every normal call passes straight through. It runs as an inline
 * script in <head>, before React hydrates, so React's first DOM write is
 * already covered.
 */
export const DOM_GUARD_SCRIPT = `(function(){if(typeof Node!=='function'||!Node.prototype)return;var p=Node.prototype;var rc=p.removeChild;p.removeChild=function(c){if(c&&c.parentNode!==this){if(window.console)console.warn('[dom-guard] skipped removeChild: node has another parent (page translated or edited by an extension?)');return c;}return rc.apply(this,arguments);};var ib=p.insertBefore;p.insertBefore=function(n,r){if(r&&r.parentNode!==this){if(window.console)console.warn('[dom-guard] skipped insertBefore: reference node has another parent (page translated or edited by an extension?)');return n;}return ib.apply(this,arguments);};})();`;
