const colors = {
  light: {
    contrast: '#181F29',
    background: '#F3F4F6',
    container: '#FFFFFF',
    gray100: '#6C7887',
    gray200: '#B0B9C2',
    gray300: '#F3F4F6',
    press: '#F2F3F5',
    shadow: '#F4F5F7',
    elevation: '#848488',
    red: '#F04452',
    blue: '#3182F6',
    operationStatus: {
      prepare: {
        background: '#FFF5E1',
        text: '#FAA131'
      },
      operate: {
        background: '#DEEBFE',
        text: '#1B64DA'
      },
      end: {
        background: '#FFEEEE',
        text: '#F04452'
      }
    }
  },
  dark: {
    contrast: '#FFFFFF',
    background: '#101012',
    container: '#18171D',
    gray100: '#A1A0A6',
    gray200: '#62626E',
    gray300: '#2C2C36',
    press: '#202028',
    shadow: '#111113',
    elevation: '#000000',
    red: '#F04251',
    blue: '#3485FA',
    operationStatus: {
      prepare: {
        background: '#3C3322',
        text: '#FFC259'
      },
      operate: {
        background: '#1B283F',
        text: '#449BFF'
      },
      end: {
        background: '#3C2020',
        text: '#F04251'
      }
    }
  }
};

export default colors;

export const campusColors = {
  cheonan: '#2C8E9A',
  singwan: '#E85239',
  yesan: '#E2981E'
};

export const scheduleColors = ['#F97316', '#10B981', '#A855F7', '#EC4899', '#06B6D4', '#EAB308'];

export const clubCategoryColors = {
  academic: {
    name: '학술',
    color: '#F97316'
  },
  sports: {
    name: '체육',
    color: '#3B82F6'
  },
  art: {
    name: '예술',
    color: '#EAB308'
  },
  hobby: {
    name: '취미',
    color: '#A855F7'
  },
  religion: {
    name: '종교',
    color: '#06B6D4'
  },
  volunteer: {
    name: '봉사',
    color: '#EC4899'
  },
  performance: {
    name: '공연',
    color: '#10B981'
  }
};
