package com.infosys.lostFoundApplication.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.NoSuchElementException;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.infosys.lostFoundApplication.bean.FoundItem;
import com.infosys.lostFoundApplication.bean.LostItem;
import com.infosys.lostFoundApplication.bean.MatchItem;
import com.infosys.lostFoundApplication.dao.FoundItemRepository;
import com.infosys.lostFoundApplication.dao.LostItemRepository;
import com.infosys.lostFoundApplication.dao.MatchItemRepository;

@ExtendWith(MockitoExtension.class)
class MatchItemServiceTest {

    @Mock LostItemRepository lostItems;
    @Mock FoundItemRepository foundItems;
    @Mock MatchItemRepository matches;
    @InjectMocks MatchItemService service;

    private LostItem lost(boolean matched) {
        return new LostItem("L1", "Bag", "Blue", "Wildcraft", "Bags", "Library", "asha", "2027-01-01", matched);
    }

    private FoundItem found() {
        return new FoundItem("F1", "Backpack", "Blue", "Wildcraft", "Bags", "Library", "ravi", "2027-01-01", false);
    }

    @Test
    void savesTheMatchFromTheStoredReports() {
        when(lostItems.findById("L1")).thenReturn(Optional.of(lost(false)));
        when(foundItems.findById("F1")).thenReturn(Optional.of(found()));

        service.confirmMatch("L1", "F1");

        ArgumentCaptor<MatchItem> saved = ArgumentCaptor.forClass(MatchItem.class);
        verify(matches).save(saved.capture());
        assertEquals("asha", saved.getValue().getLostUsername());
        assertEquals("ravi", saved.getValue().getFoundUsername());
    }

    @Test
    void refusesAnItemThatIsAlreadyMatched() {
        when(lostItems.findById("L1")).thenReturn(Optional.of(lost(true)));
        when(foundItems.findById("F1")).thenReturn(Optional.of(found()));

        assertThrows(MatchItemService.AlreadyMatchedException.class, () -> service.confirmMatch("L1", "F1"));
        verify(matches, never()).save(any());
    }

    @Test
    void refusesAnItemThatDoesNotExist() {
        when(lostItems.findById("L9")).thenReturn(Optional.empty());

        assertThrows(NoSuchElementException.class, () -> service.confirmMatch("L9", "F1"));
        verify(matches, never()).save(any());
    }
}
