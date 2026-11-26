// Runs before every test file (see "setupFiles" in package.json).
//
// AsyncStorage is a native module: in Jest there is no phone, so the real
// implementation would crash. The library ships an in-memory mock we swap in.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
