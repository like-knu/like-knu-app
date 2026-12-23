import SettingSwitchRow from '@/app/more/components/SettingSwitchRow';
import ChatIcon from '@/assets/icons/chat-dots.svg';
import { useLoungeReplyNotification } from '@/utils/loungePush';

const LoungeNotificationRow = () => {
  const { isLoaded, isOn, isSaving, change } = useLoungeReplyNotification();

  return (
    <SettingSwitchRow
      icon={ChatIcon}
      label="라운지 답글 알림"
      value={isOn}
      disabled={!isLoaded || isSaving}
      onValueChange={change}
    />
  );
};

export default LoungeNotificationRow;
