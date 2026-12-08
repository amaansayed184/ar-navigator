import {
  IconCube3dSphere,
  IconFlag,
  IconMap2,
  IconMapPinFilled,
  IconPlayerPlay,
  IconPlayerStop,
  IconX,
} from '@tabler/icons-react-native';
import { useEffect, useState } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';

import { AppButton } from '@/components/primitives/AppButton';
import { AppIcon } from '@/components/primitives/AppIcon';
import { AppText } from '@/components/primitives/AppText';
import { Colors } from '@/constants/colors';
import { Theme } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';
import type { Maneuver, NavState } from '@/core/nav/navigationEngine';
import type { HeadingSource } from '@/hooks/useNavigationSession';
import type { ManeuverKind } from '@/types/navigation';
import { formatDistance, formatDuration } from '@/utils/format';

import { maneuverIcon } from './ManeuverIcon';

const ENGINE_TO_KIND: Record<Maneuver, ManeuverKind> = {
  continue: 'straight',
  'slight-left': 'slight-left',
  'slight-right': 'slight-right',
  'turn-left': 'left',
  'turn-right': 'right',
  'u-turn': 'uturn',
  arrive: 'arrive',
  rejoin: 'straight',
  'to-start': 'depart',
};

const WALKING_SPEED = 1.3; // m/s, for the ETA

function usePalette() {
  const { colorScheme } = useAppTheme();
  return { palette: Colors[colorScheme], scheme: colorScheme };
}

/** Top card: "Turn left · 24 m · onto MG Road". */
export function NavInstructionCard({ nav, street }: { nav: NavState; street: string | null }) {
  const { palette, scheme } = usePalette();
  const ins = nav.instruction;
  const kind = ENGINE_TO_KIND[ins.maneuver];
  const warn = ins.maneuver === 'rejoin';
  const title =
    street &&
    (ins.maneuver === 'turn-left' ||
      ins.maneuver === 'turn-right' ||
      ins.maneuver.startsWith('slight'))
      ? `${ins.text} onto ${street}`
      : ins.text;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: Theme.spacing.md,
        padding: Theme.spacing.md,
        borderRadius: Theme.radius.xl,
        backgroundColor: palette.surface,
        borderWidth: 1,
        borderColor: palette.outline,
        ...Theme.shadows[scheme].lg,
      }}
    >
      <View
        style={{
          width: 56,
          height: 56,
          borderRadius: Theme.radius.lg,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor:
            kind === 'arrive' ? palette.error : warn ? palette.warning : palette.primary,
        }}
      >
        {(() => {
          const Icon = maneuverIcon(kind);
          return <Icon size={32} color={palette.onPrimary} />;
        })()}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="label-sm" color="muted">
          {warn ? 'OFF ROUTE' : 'NEXT'}
        </AppText>
        <AppText variant="title-sm" numberOfLines={2}>
          {title}
        </AppText>
        <AppText variant="body-sm" color="muted" numberOfLines={1}>
          {formatDistance(ins.distanceMeters)}
          {warn ? ' off route' : ''}
          {ins.then ? ` · ${ins.then}` : ''}
        </AppText>
      </View>
    </View>
  );
}

/** Red label pinned to the destination's projected screen position. */
export function DestinationLabel({
  x,
  y,
  name,
  distance,
}: {
  x: number;
  y: number;
  name: string;
  distance: number;
}) {
  const { palette } = usePalette();
  const { width } = useWindowDimensions();
  // keep the whole label on screen even when the destination is near the edge
  const left = Math.min(Math.max(x, 88), width - 88);
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left,
        top: y,
        transform: [{ translateX: -80 }, { translateY: -52 }],
        width: 160,
        alignItems: 'center',
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          paddingHorizontal: 10,
          paddingVertical: 6,
          borderRadius: Theme.radius.full,
          backgroundColor: palette.error,
          maxWidth: 160,
        }}
      >
        <IconMapPinFilled size={14} color="#fff" />
        <View style={{ flexShrink: 1 }}>
          <AppText variant="label-md" color="inverse" numberOfLines={1}>
            {name}
          </AppText>
        </View>
      </View>
      <View
        style={{
          marginTop: 2,
          paddingHorizontal: 8,
          paddingVertical: 2,
          borderRadius: Theme.radius.full,
          backgroundColor: palette.surface,
        }}
      >
        <AppText variant="label-sm">{formatDistance(distance)}</AppText>
      </View>
    </View>
  );
}

/**
 * Holds the destination label's screen position in its own state. The 3D scene pushes positions
 * through `register`'s setter, so only this small component re-renders.
 */
export function DestinationLabelLayer({
  register,
  name,
  distance,
  hidden,
}: {
  register: (setter: (p: { x: number; y: number; visible: boolean }) => void) => void;
  name: string;
  distance: number | null;
  hidden: boolean;
}) {
  const [point, setPoint] = useState<{ x: number; y: number; visible: boolean } | null>(null);
  useEffect(() => {
    register((p) =>
      setPoint((prev) =>
        prev &&
        prev.visible === p.visible &&
        Math.abs(prev.x - p.x) < 1 &&
        Math.abs(prev.y - p.y) < 1
          ? prev
          : p,
      ),
    );
  }, [register]);
  if (hidden || !point?.visible || distance == null) return null;
  return <DestinationLabel x={point.x} y={point.y} name={name} distance={distance} />;
}

const HEADING_LABEL: Record<HeadingSource, string> = {
  compass: 'Compass',
  movement: 'Direction of travel',
  route: 'Route direction',
  simulated: 'Simulated',
};

/** Bottom card: destination, remaining distance + ETA, progress, view / simulate / end controls. */
export function NavBottomCard({
  name,
  nav,
  accuracy,
  headingSource,
  simulate,
  onToggleSimulate,
  mode,
  onToggleMode,
  onEnd,
  status,
}: {
  name: string;
  nav: NavState;
  accuracy: number | null;
  headingSource: HeadingSource;
  simulate: boolean;
  /** omitted in AR (you can't simulate walking with a real camera) */
  onToggleSimulate?: () => void;
  mode?: 'follow' | 'overview';
  onToggleMode?: () => void;
  onEnd: () => void;
  status?: string | null;
}) {
  const { palette, scheme } = usePalette();
  return (
    <View
      style={{
        padding: Theme.spacing.lg,
        gap: Theme.spacing.md,
        borderRadius: Theme.radius.xl,
        backgroundColor: palette.surface,
        borderWidth: 1,
        borderColor: palette.outline,
        ...Theme.shadows[scheme].lg,
      }}
    >
      <View className="flex-row items-center gap-md">
        <View className="flex-1 gap-xs">
          {nav.arrived ? (
            <AppText variant="title-md" color="success">
              Arrived
            </AppText>
          ) : (
            <AppText variant="title-md" color="accent">
              {formatDuration(nav.remainingMeters / WALKING_SPEED)}
              <AppText
                variant="body-md"
                color="muted"
              >{`  ·  ${formatDistance(nav.remainingMeters)}`}</AppText>
            </AppText>
          )}
          <AppText variant="body-sm" color="muted" numberOfLines={1}>
            to {name}
          </AppText>
        </View>
        <Pressable
          onPress={onEnd}
          accessibilityLabel="End navigation"
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: palette.error,
          }}
        >
          <IconX size={22} color="#fff" />
        </Pressable>
      </View>

      <View
        style={{
          height: 6,
          borderRadius: 3,
          backgroundColor: palette.surfaceSubtle,
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            width: `${Math.round(nav.progress * 100)}%`,
            height: '100%',
            backgroundColor: palette.primary,
          }}
        />
      </View>

      <View className="flex-row flex-wrap items-center gap-sm">
        {simulate ? (
          <Chip label="SIMULATED WALK · not your GPS" tone="warning" />
        ) : (
          <Chip
            label={accuracy != null ? `GPS ±${Math.round(accuracy)} m` : 'Waiting for GPS…'}
            tone={accuracy != null && accuracy <= 20 ? 'ok' : 'muted'}
          />
        )}
        <Chip label={`Heading: ${HEADING_LABEL[headingSource]}`} tone="muted" />
        {!!status && <Chip label={status} tone="warning" />}
      </View>

      <View className="flex-row gap-sm">
        {onToggleMode && (
          <AppButton
            variant="secondary"
            size="sm"
            leftIcon={
              mode === 'follow' ? (
                <IconMap2 size={16} color={palette.onSurface} />
              ) : (
                <IconCube3dSphere size={16} color={palette.onSurface} />
              )
            }
            onPress={onToggleMode}
          >
            {mode === 'follow' ? 'Overview' : '3D follow'}
          </AppButton>
        )}
        {onToggleSimulate && (
          <AppButton
            variant="ghost"
            size="sm"
            leftIcon={
              simulate ? (
                <IconPlayerStop size={16} color={palette.primary} />
              ) : (
                <IconPlayerPlay size={16} color={palette.primary} />
              )
            }
            onPress={onToggleSimulate}
          >
            {simulate ? 'Stop simulation' : 'Simulate walk'}
          </AppButton>
        )}
      </View>
    </View>
  );
}

function Chip({ label, tone }: { label: string; tone: 'ok' | 'muted' | 'warning' }) {
  const { palette } = usePalette();
  const color =
    tone === 'ok' ? palette.success : tone === 'warning' ? palette.warning : palette.onSurfaceMuted;
  return (
    <View
      style={{
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: Theme.radius.full,
        borderWidth: 1,
        borderColor: color,
      }}
    >
      <AppText
        variant="label-sm"
        color={tone === 'ok' ? 'success' : tone === 'warning' ? 'accent' : 'muted'}
      >
        {label}
      </AppText>
    </View>
  );
}

/** Full-screen success state. */
export function ArrivalCard({
  name,
  nextName,
  onDone,
  onRestart,
}: {
  name: string;
  /** the next itinerary stop, if any — the primary button then continues the trip */
  nextName?: string | null;
  onDone: () => void;
  onRestart: () => void;
}) {
  const { palette, scheme } = usePalette();
  return (
    <View
      style={{
        position: 'absolute',
        inset: 0,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        backgroundColor: 'rgba(0,0,0,0.45)',
      }}
    >
      <View
        style={{
          width: '100%',
          maxWidth: 360,
          alignItems: 'center',
          gap: Theme.spacing.md,
          padding: Theme.spacing['2xl'],
          borderRadius: Theme.radius.xl,
          backgroundColor: palette.surface,
          ...Theme.shadows[scheme].lg,
        }}
      >
        <View
          style={{
            width: 64,
            height: 64,
            borderRadius: 32,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: palette.success,
          }}
        >
          <AppIcon Icon={IconFlag} size="lg" color="inverse" />
        </View>
        <AppText variant="label-sm" color="success">
          DESTINATION REACHED
        </AppText>
        <AppText variant="title-md" align="center">
          {name}
        </AppText>
        <View className="w-full gap-sm pt-sm">
          <AppButton fullWidth onPress={onDone}>
            {nextName ? `Next stop: ${nextName}` : 'Done'}
          </AppButton>
          <AppButton fullWidth variant="secondary" onPress={onRestart}>
            Navigate again
          </AppButton>
        </View>
      </View>
    </View>
  );
}
