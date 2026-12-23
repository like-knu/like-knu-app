import { useHomeAnnouncements } from '@/api/home';
import CardContainer from '@/common/components/CardContainer';
import FontText from '@/common/text/FontText';
import { HomeAnnouncementProps } from '@/types/homeType';
import { useRouter } from 'expo-router';
import React from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet } from 'react-native';

const HomeAnnouncement = () => {
  const { data } = useHomeAnnouncements();
  const router = useRouter();

  const renderItem = ({ item }: { item: HomeAnnouncementProps }) => (
    <Pressable onPress={() => router.push({
      pathname: '/announcement/details',
      params: { url: item.announcementUrl, id: item.announcementId, title: item.announcementTitle }
    })}>
      <FontText style={styles.content} numberOfLines={1}>
        {item.announcementTitle}
      </FontText>
    </Pressable>
  );

  return (
    <Pressable onPress={() => router.navigate('/announcement')}>
      <CardContainer title="공지사항">
        {data === undefined ? (
          <ActivityIndicator style={{ paddingVertical: 20 }} />
        ) : (
          <FlatList
            scrollEnabled={false}
            data={data}
            renderItem={renderItem}
            keyExtractor={(item) => item.announcementId}
          />
        )}
      </CardContainer>
    </Pressable>
  );
};

export default HomeAnnouncement;

const styles = StyleSheet.create({
  content: {
    fontSize: 13,
    marginBottom: 4
  }
});
