import type { Theme } from '../../../shared/game.js';
import type { Track } from './questionBuilder.js';
// Original fictional catalog. Each identifier also seeds its synthesized arrangement.
const names=['Линия','Орбита','Пульс','Север','Эхо','Свет','Ветер','Ритм','Мост','Волна','Туман','Рассвет','Город','Код','Парус','Лист','Звезда','Ночь','Мелодия','Берег','Сигнал','Круг','Звук','Река','Шаг','Искра','Путь','Грань','Сон','Горизонт','Луч','Лёд','Планета','Радио','Поток','Маяк','Лес','Дождь','Голос','Полет'];
const surnames=['Вектор','Неон','Спектр','Кварц','Фонарь','Паруса','Магнит','Глубина','Пиксель','Сектор','Меридиан','Аккорд','Точка','Контур','Полюс','Каскад','Синтез','Гранит','Океан','Импульс','Лад','Радар','Блик','Мотив','Скат','Риф','Кедр','Вольт','Сфера','Атлас','Гамма','Мрамор','Порт','Остров','Такт','Облако','Элемент','Символ','Плато','Зенит'];
export const themeIndex:Record<Theme,number>={russian_hits:0,russian_pop_rap:1,russian_rock:2,world_pop:3,hip_hop_rnb:4,rock_indie:5,electronic_dance:6,eighties_nineties:7};
export function catalog(theme:Theme):Track[]{
 const n=themeIndex[theme];
 return [...names,...names].map((name,i)=>({
  id:'s'+n+'_'+i,
  title:name+' '+(i<names.length?['города','волн','севера','света','ночи','ветра','времени','неба'][n]:['на закате','вдали','над морем','в пути','в эфире','на заре','в тишине','в полёте'][n]),
  artist:n<3?'Студия '+surnames[(i+n*7)%surnames.length]:'Studio '+['Vector','Neon','Spectrum','Quartz','Lantern','Sail','Magnet','Depth','Pixel','Sector','Meridian','Chord','Point','Contour','Pole','Cascade','Synthesis','Granite','Ocean','Pulse','Mode','Radar','Gleam','Motif','Ray','Reef','Cedar','Volt','Sphere','Atlas','Gamma','Marble','Port','Island','Beat','Cloud','Element','Symbol','Plateau','Zenith'][(i+n*7)%40]
 }));
}

