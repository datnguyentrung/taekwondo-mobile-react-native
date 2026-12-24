// Static stand-in for react-native-reanimated: animations resolve to their end value.
const React = require('react');
const RN = require('react-native');

// Layout animation builders such as FadeIn.duration(200).delay(50).
const builder = new Proxy(function () {}, { get: () => () => builder });

const createSharedValue = (initial) => ({
  value: initial,
  get() { return this.value; },
  set(next) { this.value = typeof next === 'function' ? next(this.value) : next; },
});
const useSharedValue = (initial) => React.useState(() => createSharedValue(initial))[0];

const createAnimatedComponent = (component) => component;
const identity = (value) => value;

module.exports = {
  __esModule: true,
  default: {
    View: RN.View,
    Text: RN.Text,
    Image: RN.Image,
    ScrollView: RN.ScrollView,
    FlatList: RN.FlatList,
    createAnimatedComponent,
  },
  createAnimatedComponent,
  useSharedValue,
  useAnimatedStyle: (factory) => factory(),
  useAnimatedProps: (factory) => factory(),
  useDerivedValue: (factory) => useSharedValue(factory()),
  useAnimatedRef: () => React.useRef(null),
  useAnimatedScrollHandler: () => () => {},
  useAnimatedReaction: () => {},
  useReducedMotion: () => false,
  withTiming: identity,
  withSpring: identity,
  withRepeat: identity,
  withDelay: (_delay, value) => value,
  withSequence: (...values) => values[values.length - 1],
  cancelAnimation: () => {},
  runOnJS: identity,
  runOnUI: identity,
  measure: () => null,
  scrollTo: () => {},
  interpolate: (_value, _input, output) => output[0],
  interpolateColor: (_value, _input, output) => output[0],
  Extrapolation: { CLAMP: 'clamp', EXTEND: 'extend', IDENTITY: 'identity' },
  ReduceMotion: { System: 'system', Always: 'always', Never: 'never' },
  Easing: new Proxy({}, { get: () => () => identity }),
  FadeIn: builder,
  FadeInDown: builder,
  FadeOut: builder,
  LinearTransition: builder,
};
