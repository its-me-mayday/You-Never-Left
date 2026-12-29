export const $ = (id) => document.getElementById(id);

export const isTouch = matchMedia('(pointer:coarse)').matches;
