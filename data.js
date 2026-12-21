/**
 * Dimatulac Family Reunion — Christmas Bunutan Participant Database
 * Exact hardcoded groupings for Adults and Kids.
 */
(function (global) {
  'use strict';

  const RAW_GROUPS = {
    Adults: {
      'Dimatulac-Tongol': ['Mama Viring'],
      'Dimatulac-Valencia': ['Shy', 'Edgie', 'Margot', 'Lenard', 'Mark'],
      'Dimatulac-Bacani': ['MariePher', 'Charles', 'Nina', 'Lei', 'King'],
      'Dimatulac-Punsalan': ['Bobot', 'Jojo', 'Kika', 'Fran', 'Kyle', 'Regine', 'Gracielle'],
      'Dimatulac-Magat': ['Sharon', 'Richard / Ken'],
      'Dimatulac-Nunag': ['Pedik', 'MariePedik', 'Kate', 'Janssen'],
      'Dimatulac-Dayrit': ['Vic', 'Monique', 'Danica']
    },
    Kids: {
      'Dimatulac-Valencia': ['Leon', 'Marianne', 'Miggy', 'Drei'],
      'Dimatulac-Bacani': ['Aaron'],
      'Dimatulac-Punsalan': ['Franco', 'Chichi'],
      'Dimatulac-Dayrit': ['Chloe', 'Claine']
    }
  };

  function slugify(value) {
    return String(value)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }

  function buildParticipants() {
    const list = [];
    const byId = Object.create(null);
    const byGroup = { Adults: [], Kids: [] };

    ['Adults', 'Kids'].forEach((group) => {
      const families = RAW_GROUPS[group];
      Object.keys(families).forEach((family) => {
        families[family].forEach((name) => {
          const id = `${slugify(group)}:${slugify(family)}:${slugify(name)}`;
          const participant = Object.freeze({
            id,
            name,
            family,
            group
          });
          list.push(participant);
          byId[id] = participant;
          byGroup[group].push(participant);
        });
      });
    });

    return {
      RAW_GROUPS,
      BUDGET: Object.freeze({
        Adults: '₱500',
        Kids: '₱300'
      }),
      ALL: Object.freeze(list),
      BY_ID: Object.freeze(byId),
      BY_GROUP: Object.freeze({
        Adults: Object.freeze(byGroup.Adults),
        Kids: Object.freeze(byGroup.Kids)
      }),
      getFamiliesForGroup(group) {
        if (!RAW_GROUPS[group]) return [];
        return Object.keys(RAW_GROUPS[group]);
      },
      getParticipantsForFamily(group, family) {
        return byGroup[group]
          ? byGroup[group].filter((p) => p.family === family)
          : [];
      },
      getById(id) {
        return byId[id] || null;
      }
    };
  }

  const BunutanData = buildParticipants();

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = BunutanData;
  } else {
    global.BunutanData = BunutanData;
  }
})(typeof window !== 'undefined' ? window : globalThis);
