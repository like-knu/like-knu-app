import { DataReportReason, DataReportTargetType, sendDataReport } from '@/api/dataReport';
import BottomSheet, { BottomSheetHandle } from '@/common/components/BottomSheet';
import { useTheme } from '@/common/contexts/ThemeContext';
import FontText from '@/common/text/FontText';
import { Campuses } from '@/constants/campus';
import colors, { campusColors } from '@/constants/colors';
import { fontName } from '@/constants/fonts';
import { extractErrorMessage } from '@/utils/error';
import { showToast } from '@/utils/toast';
import { useRef, useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, TextInput, View } from 'react-native';

const MAX_LENGTH = 200;

export interface ReportReasonOption {
  reason: DataReportReason;
  label: string;
}

interface DataReportModalProps {
  title: string;
  targetType: DataReportTargetType;
  /** 찾는 대상이 없어서 보내는 제보면 비운다. */
  targetId?: string;
  /** 제보할 때 보고 있던 내용. 제목 아래에도 보여준다. */
  targetDetail?: string;
  campus: Campuses;
  /** 하나뿐이면 고르는 버튼을 보여주지 않는다. */
  reasons: ReportReasonOption[];
  placeholder: string;
  initialContent?: string;
  /** 유형만 골라도 보낼 수 있는지 여부. 기타는 항상 내용을 적어야 한다. */
  contentOptional?: boolean;
  /** 제보하기 전에 확인할 수 있는 원본 페이지 */
  link?: { label: string; url: string };
  /** 보내기 전에 알려줄 내용. 버튼 위에 보여준다. */
  notice?: string;
  submitLabel?: string;
  onClose: () => void;
}

/** 앱에 표시된 정보를 제보하는 창. 열 때마다 새로 렌더링해서 쓴다. */
const DataReportModal = ({
  title, targetType, targetId, targetDetail, campus, reasons, placeholder, initialContent = '',
  contentOptional = false, link, notice, submitLabel = '제보하기', onClose
}: DataReportModalProps) => {
  const { theme } = useTheme();
  const palette = colors[theme];
  const sheetRef = useRef<BottomSheetHandle>(null);
  const [reason, setReason] = useState<DataReportReason | null>(reasons.length === 1 ? reasons[0].reason : null);
  const [content, setContent] = useState(initialContent);
  const [sending, setSending] = useState(false);
  const isEtc = reason === 'ETC';
  const canSend = reason !== null && ((contentOptional && !isEtc) || content.trim().length > 0) && !sending;

  const send = async () => {
    if (!canSend) return;
    setSending(true);
    try {
      const message = await sendDataReport({ targetType, targetId, targetDetail, campus, reason, content: content.trim() });
      const notify = () => showToast(message, theme);
      // 응답을 기다리는 동안 창을 닫았으면 바로 알린다.
      if (sheetRef.current) sheetRef.current.close(notify);
      else notify();
    } catch (error) {
      setSending(false);
      Alert.alert('제보하지 못했어요', extractErrorMessage(error, '잠시 후 다시 시도해 주세요.'));
    }
  };

  return (
    <BottomSheet ref={sheetRef} onClose={onClose}>
      <View style={styles.header}>
        <FontText fontWeight="700" style={styles.title}>{title}</FontText>
        {targetDetail && (
          <FontText fontWeight="500" style={{ color: palette.gray100 }}>{targetDetail}</FontText>
        )}
      </View>
      {reasons.length > 1 && (
        <View style={styles.reasons}>
          {reasons.map(option => {
            const active = option.reason === reason;
            return (
              <Pressable
                key={option.reason}
                onPress={() => setReason(option.reason)}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
                style={[styles.reason, { backgroundColor: active ? campusColors[campus] : palette.background }]}
              >
                <FontText
                  fontWeight="600"
                  style={[styles.reasonText, { color: active ? '#FFFFFF' : palette.gray100 }]}
                >
                  {option.label}
                </FontText>
              </Pressable>
            );
          })}
        </View>
      )}
      <TextInput
        value={content}
        onChangeText={setContent}
        placeholder={isEtc ? '어떤 점이 잘못됐는지 적어주세요' : placeholder}
        placeholderTextColor={palette.gray200}
        style={[styles.input, { color: palette.contrast, backgroundColor: palette.background }]}
        keyboardAppearance={theme}
        allowFontScaling={false}
        maxLength={MAX_LENGTH}
        multiline
      />
      {notice && <FontText style={[styles.notice, { color: palette.gray100 }]}>{notice}</FontText>}
      <Pressable
        onPress={send}
        disabled={!canSend}
        accessibilityRole="button"
        style={[styles.button, { backgroundColor: campusColors[campus], opacity: canSend ? 1 : 0.4 }]}
      >
        <FontText fontWeight="700" style={styles.buttonText}>{submitLabel}</FontText>
      </Pressable>
      {link && (
        <Pressable
          onPress={() => Linking.openURL(link.url)}
          hitSlop={8}
          accessibilityRole="link"
          style={styles.link}
        >
          <FontText fontWeight="500" style={{ color: palette.gray100 }}>{link.label}</FontText>
        </Pressable>
      )}
    </BottomSheet>
  );
};

export default DataReportModal;

const styles = StyleSheet.create({
  header: {
    gap: 4
  },
  link: {
    alignSelf: 'center'
  },
  title: {
    fontSize: 18
  },
  reasons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  reason: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
    justifyContent: 'center'
  },
  reasonText: {
    fontSize: 14
  },
  input: {
    minHeight: 96,
    maxHeight: 140,
    padding: 14,
    borderRadius: 14,
    fontFamily: fontName.medium,
    fontSize: 15,
    lineHeight: 21,
    textAlignVertical: 'top'
  },
  notice: {
    fontSize: 13,
    lineHeight: 18
  },
  button: {
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center'
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15
  }
});
