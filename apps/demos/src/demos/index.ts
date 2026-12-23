// Every demo, by the name a docs page gives `<Demo name>`: its file's.
import type { ComponentType } from 'react';

import Button from './button';
import ButtonDisabled from './button-disabled';
import ButtonLoading from './button-loading';
import ContextMenu from './context-menu';
import ControlGroup from './control-group';
import Dialog from './dialog';
import Divider from './divider';
import DropdownMenu from './dropdown-menu';
import DropdownMenuPresets from './dropdown-menu-presets';
import EmptyState from './empty-state';
import EmptyStateHorizontal from './empty-state-horizontal';
import EnvelopeEditor from './envelope-editor';
import EnvelopeEditorControlled from './envelope-editor-controlled';
import EqualizerReference from './equalizer-reference';
import Fader from './fader';
import FrequencyKeyboard from './frequency-keyboard';
import Gallery from './gallery';
import Knob from './knob';
import LevelMeter from './level-meter';
import LevelMeterLive from './level-meter-live';
import LevelMeterLiveRms from './level-meter-live-rms';
import LevelMeterRms from './level-meter-rms';
import LevelMeterStereo from './level-meter-stereo';
import LongNames from './long-names';
import MixedValues from './mixed-values';
import Panel from './panel';
import Plot from './plot';
import PlotAutomation from './plot-automation';
import PlotBars from './plot-bars';
import PlotCompressor from './plot-compressor';
import PlotEdit from './plot-edit';
import PlotEnvelope from './plot-envelope';
import PlotEq from './plot-eq';
import PlotSpectrogram from './plot-spectrogram';
import PlotSpectrogramFrequencyY from './plot-spectrogram-frequency-y';
import PlotSpectrum from './plot-spectrum';
import PlotWaveform from './plot-waveform';
import Popover from './popover';
import PopoverArrows from './popover-arrows';
import SegmentedControl from './segmented-control';
import Select from './select';
import SelectStates from './select-states';
import SelectableList from './selectable-list';
import SelectableListActions from './selectable-list-actions';
import SelectableListPresets from './selectable-list-presets';
import SelectableListSections from './selectable-list-sections';
import Showcase from './showcase';
import Slider from './slider';
import Spectrogram from './spectrogram';
import Submenu from './submenu';
import SynthVoice from './synth-voice';
import TextField from './text-field';
import TextFieldAffix from './text-field-affix';
import TextFieldRename from './text-field-rename';
import TextFieldSearch from './text-field-search';
import TextFieldStates from './text-field-states';
import TextFieldStatus from './text-field-status';
import TextFieldValidation from './text-field-validation';
import ThemeSwitch from './theme-switch';
import Toggle from './toggle';
import ToggleIcon from './toggle-icon';
import ToggleState from './toggle-state';
import Tooltip from './tooltip';
import ValueField from './value-field';
import ValueFieldBoth from './value-field-both';
import ValueFieldOverflow from './value-field-overflow';
import ValueFieldPlain from './value-field-plain';
import ValueFieldPrefix from './value-field-prefix';
import XyPad from './xy-pad';
import XyPadFilter from './xy-pad-filter';

export const demos: Readonly<Record<string, ComponentType>> = {
  gallery: Gallery,
  'long-names': LongNames,
  'mixed-values': MixedValues,
  button: Button,
  'button-loading': ButtonLoading,
  'button-disabled': ButtonDisabled,
  toggle: Toggle,
  'toggle-icon': ToggleIcon,
  'toggle-state': ToggleState,
  'segmented-control': SegmentedControl,
  'theme-switch': ThemeSwitch,
  select: Select,
  'selectable-list': SelectableList,
  'selectable-list-sections': SelectableListSections,
  'selectable-list-actions': SelectableListActions,
  'selectable-list-presets': SelectableListPresets,
  'select-states': SelectStates,
  'dropdown-menu': DropdownMenu,
  'dropdown-menu-presets': DropdownMenuPresets,
  'context-menu': ContextMenu,
  submenu: Submenu,
  popover: Popover,
  'popover-arrows': PopoverArrows,
  tooltip: Tooltip,
  knob: Knob,
  showcase: Showcase,
  slider: Slider,
  fader: Fader,
  'text-field': TextField,
  'text-field-validation': TextFieldValidation,
  'text-field-states': TextFieldStates,
  'text-field-search': TextFieldSearch,
  'text-field-status': TextFieldStatus,
  'text-field-affix': TextFieldAffix,
  'text-field-rename': TextFieldRename,
  'value-field': ValueField,
  'value-field-overflow': ValueFieldOverflow,
  'value-field-plain': ValueFieldPlain,
  'value-field-prefix': ValueFieldPrefix,
  'value-field-both': ValueFieldBoth,
  'level-meter': LevelMeter,
  plot: Plot,
  'xy-pad': XyPad,
  panel: Panel,
  'control-group': ControlGroup,
  dialog: Dialog,
  divider: Divider,
  'empty-state': EmptyState,
  'empty-state-horizontal': EmptyStateHorizontal,
  'plot-eq': PlotEq,
  'equalizer-reference': EqualizerReference,
  'plot-edit': PlotEdit,
  'plot-spectrum': PlotSpectrum,
  spectrogram: Spectrogram,
  'frequency-keyboard': FrequencyKeyboard,
  'plot-bars': PlotBars,
  'plot-compressor': PlotCompressor,
  'plot-envelope': PlotEnvelope,
  'plot-waveform': PlotWaveform,
  'plot-automation': PlotAutomation,
  'xy-pad-filter': XyPadFilter,
  'envelope-editor': EnvelopeEditor,
  'envelope-editor-controlled': EnvelopeEditorControlled,
  'synth-voice': SynthVoice,
  'level-meter-stereo': LevelMeterStereo,
  'level-meter-live': LevelMeterLive,
  'level-meter-live-rms': LevelMeterLiveRms,
  'level-meter-rms': LevelMeterRms,
  'plot-spectrogram': PlotSpectrogram,
  'plot-spectrogram-frequency-y': PlotSpectrogramFrequencyY,
};
