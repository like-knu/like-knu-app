import ClassicTabs from '@/common/components/ClassicTabs';
import LiquidGlassTabs from '@/common/components/LiquidGlassTabs';
import { isLiquidGlassAvailable } from 'expo-glass-effect';
import React from 'react';

const TabLayout = () => isLiquidGlassAvailable() ? <LiquidGlassTabs /> : <ClassicTabs />;

export default TabLayout;
