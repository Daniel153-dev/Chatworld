declare module '@react-native-community/slider' {
  import { Component } from 'react';
  import { ViewStyle } from 'react-native';

  export interface SliderProps {
    value?: number;
    disabled?: boolean;
    maximumValue?: number;
    minimumTrackTintColor?: string;
    minimumValue?: number;
    onSlidingComplete?: (value: number) => void;
    onValueChange?: (value: number) => void;
    step?: number;
    maximumTrackTintColor?: string;
    thumbTintColor?: string;
    style?: ViewStyle;
  }

  export default class Slider extends Component<SliderProps> {}
}
