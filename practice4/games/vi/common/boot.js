
// Single-language bootloader.
(function() {
  // Application path.
  var appName = location.pathname.match(/\/([-\w]+)(\.html)?$/);
  appName = appName ? appName[1].replace('-', '/') : 'index';

  // Only one language.
  var lang = 'vi';
  window['BlocklyGamesLanguages'] = [lang];
  window['BlocklyGamesLang'] = lang;

  // Load the language pack.
  var script = document.createElement('script');
  script.src = appName + '/generated/' + lang + '/compressed.js';
  script.type = 'text/javascript';
  script.async = false;
  document.head.appendChild(script);

  // Classroom progress and bilingual controls shared by every offline game.
  var courseStyle = document.createElement('link');
  courseStyle.rel = 'stylesheet';
  courseStyle.href = '../../assets/course-tools.css';
  document.head.appendChild(courseStyle);

  var courseCore = document.createElement('script');
  courseCore.src = '../../assets/progress-core.js';
  courseCore.async = false;
  courseCore.onload = function() {
    var courseTools = document.createElement('script');
    courseTools.src = '../../assets/course-tools.js';
    courseTools.async = false;
    document.head.appendChild(courseTools);
  };
  document.head.appendChild(courseCore);
})();
