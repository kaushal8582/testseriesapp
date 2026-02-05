import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ScrollView,
} from 'react-native';
import { Card } from '../components/Card';
import { Loading } from '../components/Loading';
import { COLORS, FONT_SIZES, SPACING } from '../constants';
import { Transaction, TransactionHistory } from '../types';
import * as userApi from '../api/user';
import { RootStackParamList } from '../types';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

type TransactionHistoryScreenNavigationProp = StackNavigationProp<
  RootStackParamList,
  'TransactionHistory'
>;
type TransactionHistoryScreenRouteProp = RouteProp<RootStackParamList, 'TransactionHistory'>;

interface Props {
  navigation: TransactionHistoryScreenNavigationProp;
  route: TransactionHistoryScreenRouteProp;
}

type FilterType = 'all' | 'xp' | 'coins';

export const TransactionHistoryScreen: React.FC<Props> = ({ navigation, route }) => {
  const { type: initialType } = route.params || {};
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [totals, setTotals] = useState<TransactionHistory['totals'] | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filterType, setFilterType] = useState<FilterType>(initialType || 'all');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [expandedTransactions, setExpandedTransactions] = useState<Set<string>>(new Set());

  useEffect(() => {
    setPage(1);
    setTransactions([]);
    setExpandedTransactions(new Set());
    setLoading(true);
    loadTransactions(true);
  }, [filterType]);

  const loadTransactions = async (isRefresh = false) => {
    try {
      const currentPage = isRefresh ? 1 : page;
      const response = await userApi.getTransactionHistory({
        type: filterType === 'all' ? 'all' : filterType,
        page: currentPage,
        limit: 20,
      });

      if (isRefresh || currentPage === 1) {
        setTransactions(response.transactions);
        setPage(2); // Set to 2 because we just loaded page 1
      } else {
        setTransactions(prev => [...prev, ...response.transactions]);
        setPage(prev => prev + 1);
      }

      setTotals(response.totals);
      setHasMore(currentPage < response.pagination.pages);
    } catch (error: any) {
      console.error('Failed to load transactions:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    setPage(1);
    await loadTransactions(true);
  };

  const loadMore = () => {
    if (!loading && hasMore && !refreshing) {
      loadTransactions(false);
    }
  };

  const formatDate = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;

    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
    });
  };

  const getSourceIcon = (source: string, type: 'xp' | 'coins') => {
    if (source === 'daily_challenge') {
      return 'calendar';
    }
    if (source === 'account_creation') {
      return 'gift';
    }
    if (source === 'test_completion') {
      return type === 'xp' ? 'trophy' : 'star';
    }
    return 'add-circle';
  };

  const getSourceLabel = (source: string, sourceName: string, isDailyChallenge: boolean) => {
    if (source === 'account_creation') {
      return 'Welcome Bonus';
    }
    if (isDailyChallenge) {
      return `Daily Challenge: ${sourceName}`;
    }
    return sourceName;
  };

  const renderTransaction = ({ item }: { item: Transaction }) => {
    const hasBonuses = Object.values(item.bonuses).some(val => val && val > 0);
    const transactionKey = `${item.sourceId}-${item.timestamp}`;
    const expanded = expandedTransactions.has(transactionKey);

    const toggleExpanded = () => {
      if (hasBonuses) {
        setExpandedTransactions(prev => {
          const newSet = new Set(prev);
          if (newSet.has(transactionKey)) {
            newSet.delete(transactionKey);
          } else {
            newSet.add(transactionKey);
          }
          return newSet;
        });
      }
    };

    return (
      <Card style={styles.transactionCard}>
        <TouchableOpacity
          onPress={toggleExpanded}
          activeOpacity={hasBonuses ? 0.7 : 1}
        >
          <View style={styles.transactionHeader}>
            <View style={styles.transactionLeft}>
              <View
                style={[
                  styles.iconContainer,
                  item.type === 'xp' ? styles.xpIconContainer : styles.coinsIconContainer,
                ]}
              >
                <Ionicons
                  name={getSourceIcon(item.source, item.type) as any}
                  size={24}
                  color={item.type === 'xp' ? COLORS.secondary : COLORS.accent}
                />
              </View>
              <View style={styles.transactionInfo}>
                <Text style={styles.transactionSource}>
                  {getSourceLabel(item.source, item.sourceName, item.isDailyChallenge)}
                </Text>
                {item.examName && (
                  <Text style={styles.transactionExam}>{item.examName}</Text>
                )}
                <Text style={styles.transactionTime}>{formatDate(item.timestamp)}</Text>
              </View>
            </View>
            <View style={styles.transactionRight}>
              <Text
                style={[
                  styles.transactionAmount,
                  item.type === 'xp' ? styles.xpAmount : styles.coinsAmount,
                ]}
              >
                {item.type === 'xp' ? '+' : '+'}
                {item.amount.toLocaleString('en-IN')}
              </Text>
              <Text style={styles.transactionType}>
                {item.type === 'xp' ? 'XP' : 'Coins'}
              </Text>
            </View>
          </View>

          {hasBonuses && expanded && (
            <View style={styles.bonusesContainer}>
              <Text style={styles.bonusesTitle}>Bonuses:</Text>
              <View style={styles.bonusesList}>
                {item.bonuses.base && item.bonuses.base > 0 && (
                  <View style={styles.bonusItem}>
                    <Text style={styles.bonusLabel}>Base:</Text>
                    <Text style={styles.bonusValue}>+{item.bonuses.base}</Text>
                  </View>
                )}
                {item.bonuses.score && item.bonuses.score > 0 && (
                  <View style={styles.bonusItem}>
                    <Text style={styles.bonusLabel}>Score:</Text>
                    <Text style={styles.bonusValue}>+{item.bonuses.score}</Text>
                  </View>
                )}
                {item.bonuses.accuracy && item.bonuses.accuracy > 0 && (
                  <View style={styles.bonusItem}>
                    <Text style={styles.bonusLabel}>Accuracy:</Text>
                    <Text style={styles.bonusValue}>+{item.bonuses.accuracy}</Text>
                  </View>
                )}
                {item.bonuses.streak && item.bonuses.streak > 0 && (
                  <View style={styles.bonusItem}>
                    <Text style={styles.bonusLabel}>Streak:</Text>
                    <Text style={styles.bonusValue}>+{item.bonuses.streak}</Text>
                  </View>
                )}
                {item.bonuses.speed && item.bonuses.speed > 0 && (
                  <View style={styles.bonusItem}>
                    <Text style={styles.bonusLabel}>Speed:</Text>
                    <Text style={styles.bonusValue}>+{item.bonuses.speed}</Text>
                  </View>
                )}
                {item.bonuses.perfect && item.bonuses.perfect > 0 && (
                  <View style={styles.bonusItem}>
                    <Text style={styles.bonusLabel}>Perfect:</Text>
                    <Text style={styles.bonusValue}>+{item.bonuses.perfect}</Text>
                  </View>
                )}
                {item.bonuses.firstAttempt && item.bonuses.firstAttempt > 0 && (
                  <View style={styles.bonusItem}>
                    <Text style={styles.bonusLabel}>First Attempt:</Text>
                    <Text style={styles.bonusValue}>+{item.bonuses.firstAttempt}</Text>
                  </View>
                )}
                {item.bonuses.level && item.bonuses.level > 0 && (
                  <View style={styles.bonusItem}>
                    <Text style={styles.bonusLabel}>Level:</Text>
                    <Text style={styles.bonusValue}>+{item.bonuses.level}</Text>
                  </View>
                )}
              </View>
            </View>
          )}
        </TouchableOpacity>
      </Card>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="receipt-outline" size={64} color={COLORS.textSecondary} />
      <Text style={styles.emptyText}>No transactions found</Text>
      <Text style={styles.emptySubtext}>
        {filterType === 'all'
          ? 'Your transaction history will appear here'
          : `No ${filterType === 'xp' ? 'XP' : 'coins'} transactions yet`}
      </Text>
    </View>
  );

  if (loading && transactions.length === 0) {
    return <Loading message="Loading transaction history..." />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Transaction History</Text>
      </View>

      {/* Totals Summary */}
      {totals && (
        <View style={styles.totalsContainer}>
          <Card style={styles.totalsCard}>
            <View style={styles.totalsRow}>
              <View style={styles.totalItem}>
                <Ionicons name="trending-up" size={20} color={COLORS.secondary} />
                <Text style={styles.totalLabel}>Total XP</Text>
                <Text style={styles.totalValue}>{totals.totalXP.toLocaleString('en-IN')}</Text>
              </View>
              <View style={styles.totalDivider} />
              <View style={styles.totalItem}>
                <Ionicons name="star" size={20} color={COLORS.accent} />
                <Text style={styles.totalLabel}>Coins Earned</Text>
                <Text style={styles.totalValue}>
                  {totals.totalCoinsEarned.toLocaleString('en-IN')}
                </Text>
              </View>
              <View style={styles.totalDivider} />
              <View style={styles.totalItem}>
                <Ionicons name="wallet" size={20} color={COLORS.primary} />
                <Text style={styles.totalLabel}>Current Coins</Text>
                <Text style={styles.totalValue}>{totals.currentCoins.toLocaleString('en-IN')}</Text>
              </View>
            </View>
          </Card>
        </View>
      )}

      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        <TouchableOpacity
          style={[styles.filterTab, filterType === 'all' && styles.filterTabActive]}
          onPress={() => setFilterType('all')}
        >
          <Text
            style={[styles.filterTabText, filterType === 'all' && styles.filterTabTextActive]}
          >
            All
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterTab, filterType === 'xp' && styles.filterTabActive]}
          onPress={() => setFilterType('xp')}
        >
          <Ionicons
            name="trophy"
            size={16}
            color={filterType === 'xp' ? COLORS.white : COLORS.textSecondary}
            style={{ marginRight: SPACING.xs }}
          />
          <Text style={[styles.filterTabText, filterType === 'xp' && styles.filterTabTextActive]}>
            XP
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterTab, filterType === 'coins' && styles.filterTabActive]}
          onPress={() => setFilterType('coins')}
        >
          <Ionicons
            name="star"
            size={16}
            color={filterType === 'coins' ? COLORS.white : COLORS.textSecondary}
            style={{ marginRight: SPACING.xs }}
          />
          <Text
            style={[styles.filterTabText, filterType === 'coins' && styles.filterTabTextActive]}
          >
            Coins
          </Text>
        </TouchableOpacity>
      </View>

      {/* Transactions List */}
      <FlatList
        data={transactions}
        renderItem={renderTransaction}
        keyExtractor={(item, index) => `${item.sourceId}-${item.timestamp}-${index}`}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={renderEmptyState}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.md,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    marginRight: SPACING.md,
  },
  title: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  totalsContainer: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.sm,
  },
  totalsCard: {
    marginBottom: 0,
  },
  totalsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  totalItem: {
    alignItems: 'center',
    flex: 1,
  },
  totalDivider: {
    width: 1,
    height: 40,
    backgroundColor: COLORS.border,
  },
  totalLabel: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  totalValue: {
    fontSize: FONT_SIZES.md,
    fontWeight: 'bold',
    color: COLORS.text,
    marginTop: SPACING.xs / 2,
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    gap: SPACING.sm,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  filterTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: 8,
    backgroundColor: COLORS.background,
  },
  filterTabActive: {
    backgroundColor: COLORS.primary,
  },
  filterTabText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  filterTabTextActive: {
    color: COLORS.white,
    fontWeight: '600',
  },
  listContent: {
    padding: SPACING.lg,
    paddingTop: SPACING.md,
  },
  transactionCard: {
    marginBottom: SPACING.md,
  },
  transactionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  transactionLeft: {
    flexDirection: 'row',
    flex: 1,
    alignItems: 'flex-start',
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  xpIconContainer: {
    backgroundColor: COLORS.secondary + '20',
  },
  coinsIconContainer: {
    backgroundColor: COLORS.accent + '20',
  },
  transactionInfo: {
    flex: 1,
  },
  transactionSource: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.xs / 2,
  },
  transactionExam: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs / 2,
  },
  transactionTime: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
  },
  transactionRight: {
    alignItems: 'flex-end',
  },
  transactionAmount: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    marginBottom: SPACING.xs / 2,
  },
  xpAmount: {
    color: COLORS.secondary,
  },
  coinsAmount: {
    color: COLORS.accent,
  },
  transactionType: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
  },
  bonusesContainer: {
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  bonusesTitle: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  bonusesList: {
    gap: SPACING.xs,
  },
  bonusItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bonusLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  bonusValue: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.success,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: SPACING.xxl,
  },
  emptyText: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
    marginTop: SPACING.md,
  },
  emptySubtext: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
    textAlign: 'center',
  },
});
