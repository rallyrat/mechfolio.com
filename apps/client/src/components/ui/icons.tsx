import React from 'react';
import type { ColorValue, StyleProp, ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { paths } from './iconPaths';

type Weight = 'regular' | 'fill' | 'bold';
export type IconProps = { size?: number; color?: ColorValue; weight?: Weight; style?: StyleProp<ViewStyle> };
export type Icon = (props: IconProps) => React.JSX.Element;

const icon = (outline: Record<Weight, string>): Icon =>
  function PhosphorIcon({ size = 24, color = '#000', weight = 'regular', style }) {
    return (
      <Svg viewBox="0 0 256 256" width={size} height={size} style={style}>
        <Path d={outline[weight]} fill={color} />
      </Svg>
    );
  };

/** The app's icon set: Phosphor. After adding one here, run scripts/icon-paths.mjs for its outline. */
export const ArrowLeftIcon = icon(paths.ArrowLeft);
export const ArrowsLeftRightIcon = icon(paths.ArrowsLeftRight);
export const BellIcon = icon(paths.Bell);
export const BuildingsIcon = icon(paths.Buildings);
export const CalendarBlankIcon = icon(paths.CalendarBlank);
export const CameraIcon = icon(paths.Camera);
export const CarIcon = icon(paths.Car);
export const CaretDownIcon = icon(paths.CaretDown);
export const CaretLeftIcon = icon(paths.CaretLeft);
export const CaretRightIcon = icon(paths.CaretRight);
export const CheckIcon = icon(paths.Check);
export const CheckCircleIcon = icon(paths.CheckCircle);
export const CircleDashedIcon = icon(paths.CircleDashed);
export const ClipboardTextIcon = icon(paths.ClipboardText);
export const ClockIcon = icon(paths.Clock);
export const CopyIcon = icon(paths.Copy);
export const DotsThreeIcon = icon(paths.DotsThree);
export const DownloadSimpleIcon = icon(paths.DownloadSimple);
export const EnvelopeIcon = icon(paths.Envelope);
export const EnvelopeSimpleIcon = icon(paths.EnvelopeSimple);
export const EyeIcon = icon(paths.Eye);
export const EyeSlashIcon = icon(paths.EyeSlash);
export const FileTextIcon = icon(paths.FileText);
export const GearIcon = icon(paths.Gear);
export const HouseIcon = icon(paths.House);
export const IdentificationCardIcon = icon(paths.IdentificationCard);
export const ImageIcon = icon(paths.Image);
export const InfoIcon = icon(paths.Info);
export const ListChecksIcon = icon(paths.ListChecks);
export const MagnifyingGlassIcon = icon(paths.MagnifyingGlass);
export const MapPinIcon = icon(paths.MapPin);
export const MinusIcon = icon(paths.Minus);
export const MoonIcon = icon(paths.Moon);
export const NoteIcon = icon(paths.Note);
export const PackageIcon = icon(paths.Package);
export const PaperPlaneTiltIcon = icon(paths.PaperPlaneTilt);
export const PencilSimpleIcon = icon(paths.PencilSimple);
export const PhoneIcon = icon(paths.Phone);
export const PlusIcon = icon(paths.Plus);
export const ProhibitIcon = icon(paths.Prohibit);
export const SignOutIcon = icon(paths.SignOut);
export const SquaresFourIcon = icon(paths.SquaresFour);
export const SunIcon = icon(paths.Sun);
export const DeviceMobileIcon = icon(paths.DeviceMobile);
export const TrashIcon = icon(paths.Trash);
export const UserCircleIcon = icon(paths.UserCircle);
export const UserPlusIcon = icon(paths.UserPlus);
export const UsersIcon = icon(paths.Users);
export const UsersThreeIcon = icon(paths.UsersThree);
export const WarningCircleIcon = icon(paths.WarningCircle);
export const WarningIcon = icon(paths.Warning);
export const WrenchIcon = icon(paths.Wrench);
export const XIcon = icon(paths.X);
export const XCircleIcon = icon(paths.XCircle);
export const ArrowClockwiseIcon = icon(paths.ArrowClockwise);
