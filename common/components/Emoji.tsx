import BentoEmoji from '@/assets/emojis/bento.svg';
import CalendarEmoji from '@/assets/emojis/calendar.svg';
import FireEmoji from '@/assets/emojis/fire.svg';
import JoyEmoji from '@/assets/emojis/joy.svg';
import SchoolEmoji from '@/assets/emojis/school.svg';
import SpeechEmoji from '@/assets/emojis/speech.svg';
import ThumbsUpEmoji from '@/assets/emojis/thumbs-up.svg';

// 토스페이스 원본 SVG. 라이선스에 따라 수정하지 않고 사용한다. (assets/emojis/LICENSE.txt)
const EMOJIS = {
  bento: BentoEmoji,
  calendar: CalendarEmoji,
  fire: FireEmoji,
  joy: JoyEmoji,
  school: SchoolEmoji,
  speech: SpeechEmoji,
  thumbsUp: ThumbsUpEmoji
};

export type EmojiName = keyof typeof EMOJIS;

interface EmojiProps {
  name: EmojiName;
  size: number;
}

const Emoji = ({ name, size }: EmojiProps) => {
  const Svg = EMOJIS[name];
  return <Svg width={size} height={size} />;
};

export default Emoji;
