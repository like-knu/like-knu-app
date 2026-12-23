export const flatMapRemoveDuplicate = <T>(data: T[] | undefined): T[] => {
  return data ? [...new Set(data.flatMap(value => value).map(item => JSON.stringify(item)))].map(json => JSON.parse(json)) : [];
};

export const sortPinElementTop = <T>(list: T[], predicate: (arg: T) => boolean): T[] => {
  const cloneList = list.slice();
  const index = cloneList.findIndex(predicate);
  if (index !== -1) {
    const [element] = cloneList.splice(index, 1);
    cloneList.unshift(element);
  }
  return cloneList;
};

/** 순서와 관계없이 같은 값들인지 확인한다. 중복이 없는 목록에 쓴다. */
export const isSameSet = <T>(a: T[], b: T[]) => a.length === b.length && a.every((item) => b.includes(item));
