"use client";

export default function Live2DMascot() {
  return (
    <>
      <link rel="stylesheet" href="/live2d-onweb/waifu.css" />
      <div id="waifu">
        <div id="waifu-message" />
        <div className="waifu-tool">
          <span className="icon-next" />
          <span className="icon-home" />
          <span className="icon-message" />
          <span className="icon-camera" />
          <span className="icon-volumeup" />
          <span className="icon-volumedown" />
          <span className="icon-about" />
          <span className="icon-cross" />
        </div>
        <canvas id="live2d2" />
        <canvas id="live2d4" />
      </div>
      <script
        dangerouslySetInnerHTML={{
          __html: `
            (function() {
              function load(src, type) {
                return new Promise(function(resolve, reject) {
                  if (document.querySelector('script[src="' + src + '"]')) { resolve(); return; }
                  var s = document.createElement('script');
                  s.src = src;
                  if (type) s.type = type;
                  s.async = false;
                  s.onload = function() { resolve(); };
                  s.onerror = function() { reject(new Error(src)); };
                  document.body.appendChild(s);
                });
              }
              load('/live2d-onweb/live2d_bundle.js')
                .then(function() { return load('/live2d-onweb/waifu-tips.js', 'module'); })
                .then(function() {
                  // Voice: speak balloon text using Web Speech API (Japanese)
                  try {
                    var msgEl = document.getElementById('waifu-message');
                    if (msgEl && 'speechSynthesis' in window) {
                      var last = '';
                      var obs = new MutationObserver(function() {
                        var txt = (msgEl.textContent || '').trim();
                        if (txt && txt !== last) {
                          last = txt;
                          var u = new SpeechSynthesisUtterance(txt);
                          u.lang = 'ja-JP';
                          u.rate = 1.0;
                          window.speechSynthesis.cancel();
                          window.speechSynthesis.speak(u);
                        }
                      });
                      obs.observe(msgEl, { childList: true, subtree: true, characterData: true });
                    }
                  } catch (e) { console.warn('TTS init failed:', e); }
                  console.log('Live2D widget loaded');
                })
                .catch(function(e) { console.error('Live2D load failed:', e); });
            })();
          `,
        }}
      />
    </>
  );
}
