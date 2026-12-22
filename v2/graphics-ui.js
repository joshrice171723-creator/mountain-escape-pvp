import './graphics-ui.css';
import {mountLog} from './performance-log.js'

export function mountGraphics(view) {
  const trigger = document.createElement('button');
  trigger.id = 'graphics';
  trigger.className = 'rim';
  trigger.title = 'Graphics settings';
  trigger.setAttribute('aria-label', trigger.title);
  trigger.setAttribute('aria-controls', 'graphics-panel');
  trigger.setAttribute('aria-expanded', 'false');
  trigger.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">
    <path fill="currentColor" fill-rule="evenodd" d="M10 1h4l.6 3 1.3.6 2.6-1.7 2.6 2.6-1.7 2.6.6 1.3 3 .6v4l-3 .6-.6 1.3 1.7 2.6-2.6 2.6-2.6-1.7-1.3.6-.6 3h-4l-.6-3-1.3-.6-2.6 1.7-2.6-2.6 1.7-2.6-.6-1.3-3-.6v-4l3-.6.6-1.3-1.7-2.6 2.6-2.6 2.6 1.7 1.3-.6ZM12 7a5 5 0 1 0 0 10 5 5 0 1 0 0-10"/>
  </svg>`;
  document.querySelector('#guide').before(trigger);

  const panel = document.createElement('section');
  panel.id = 'graphics-panel';
  panel.setAttribute('popover','manual');
  panel.className = 'rim';
  panel.hidden = true;
  panel.setAttribute('aria-labelledby', 'graphics-title');
  panel.innerHTML = `<header><strong id="graphics-title">Graphics</strong>
    <button aria-label="Close graphics settings">&times;</button></header>
    <fieldset><legend>Quality</legend><div>
      ${['Low','Medium','High','Ultra'].map(label => `<label>
        <input type="radio" name="graphics-quality" value="${label.toLowerCase()}">
        <span>${label}</span></label>`).join('')}
    </div></fieldset>
    
    <label><input id="adaptive-quality" type="checkbox" aria-describedby="adaptive-note">Adaptive quality</label>
    <p id="adaptive-note">Lower resolution and shadows when play slows. Turn off to keep the selected quality.</p>
    <label><input id="front-light" type="checkbox">Front lighting</label>
    <label><input id="fog-effects" type="checkbox">Fog</label>
    <label><input id="weather-effects" type="checkbox" aria-describedby="weather-note">Weather
      <b id="weather-state" aria-hidden="true"></b></label>
    <p id="weather-note">Weather still affects combat when visuals are off.</p>
    <button id="edit-face">Customize character</button>
    <button id="view-outfit">View outfit</button>
    <fieldset class="sample-looks" hidden><legend>Preview an outfit</legend><div>
      <button data-sample="knight">Knight</button><button data-sample="mage">Wizard</button>
    </div>
    <a href="/atelier" target="_blank" rel="noopener">Open 3D model viewer ↗</a></fieldset>
    <p id="perf-summary"></p>
    <a href="#performance" target="_blank" rel="noopener" style="display:block;color:#ffdc92;margin-bottom:8px">Wilderness running report ↗</a>
    <button id="perf-export">Export performance log</button>
    <a href="/welcome" style="display:block;text-align:center;color:#ffdc92">Account &amp; character</a><footer>A / D to orbit &middot; Scroll wheel to zoom</footer>`;
  document.querySelector('#hud').append(panel);
  mountLog(panel)
  const samples=panel.querySelector('.sample-looks');
  for(const btn of samples.querySelectorAll('[data-sample]'))btn.onclick=()=>{
    if(view.outfitCamera)view.previewOutfit();
    view.previewOutfit(btn.dataset.sample);
    close();
  };
  const adaptive=panel.querySelector('#adaptive-quality')
  adaptive.onchange=()=>view.setAdaptiveQuality(adaptive.checked)
  const light = panel.querySelector('#front-light');
  const fog = panel.querySelector('#fog-effects');
  fog.checked=view.fogEffects;
  fog.onchange=()=>view.setFogEffects(fog.checked);
  const weather = panel.querySelector('#weather-effects');
  const weatherState = panel.querySelector('#weather-state');
  function showWeather(){
    weather.checked=view.weatherEffects;
    weatherState.textContent=weather.checked?'On':'Off';
  }
  weather.onchange=()=>{view.setWeatherEffects(weather.checked);showWeather()};
  showWeather();
  const outfit = panel.querySelector('#view-outfit');
  panel.querySelector('#edit-face').onclick=()=>{close();view.editFace()};
  outfit.onclick = () => { view.previewOutfit(); close(); };
  const presets = panel.querySelectorAll('[name=graphics-quality]');
  light.onchange = () => view.setPortraitLight(light.checked);
  for (const preset of presets) preset.onchange = () => {view.setQuality(preset.value);samples.hidden=!view.trial};

  function close(restore = true) {
    panel.hidePopover?.();
    panel.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    if (restore) trigger.focus({preventScroll:true});
  }
  trigger.onclick = () => {
    if (!panel.hidden) return close();
    samples.hidden=!view.trial;
    outfit.textContent = view.outfitCamera ? 'Restore camera' : 'View outfit';
    adaptive.checked = view.adaptiveQuality!==false;
    light.checked = view.portraitLight ?? true;
    showWeather();
    for (const preset of presets) preset.checked = preset.value === (view.quality ?? 'high');
    panel.hidden = false;
    panel.showPopover?.();
    trigger.setAttribute('aria-expanded', 'true');
    panel.querySelector('input:checked')?.focus({preventScroll:true});
  };
  panel.querySelector('button').onclick = () => close();
  function dismiss(e) {
    if (!panel.hidden && !panel.contains(e.target) && !trigger.contains(e.target)) close(false);
  }
  document.addEventListener('pointerdown', dismiss, true);
  document.addEventListener('focusin', dismiss, true);
  document.addEventListener('keydown', e => {
    if (panel.hidden || e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    close();
  }, true);
}

