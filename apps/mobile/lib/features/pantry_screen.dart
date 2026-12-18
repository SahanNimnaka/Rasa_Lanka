import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../core/errors.dart';
import '../core/theme/app_theme.dart';
import '../core/widgets.dart';
import '../models/ingredient.dart';
import '../models/selected_ingredient.dart';
import '../services/catalog_service.dart';
import '../services/pantry_service.dart';

class PantryScreen extends ConsumerStatefulWidget {
  const PantryScreen({super.key});

  @override
  ConsumerState<PantryScreen> createState() => _PantryScreenState();
}

class _PantryScreenState extends ConsumerState<PantryScreen> {
  List<PantryEntry> _entries = const [];
  bool _isLoading = true;
  String? _errorMessage;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });
    try {
      final service = ref.read(pantryServiceProvider);
      final all = <PantryEntry>[];
      var page = 1;
      while (true) {
        final batch = await service.list(page: page);
        all.addAll(batch);
        if (batch.length < 15) break;
        page++;
        if (page > 20) break;
      }
      if (!mounted) return;
      setState(() {
        _entries = all;
        _isLoading = false;
      });
    } catch (error) {
      if (!mounted) return;
      setState(() {
        _errorMessage = friendlyError(error);
        _isLoading = false;
      });
    }
  }

  Future<void> _openAddSheet() async {
    final changed = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (_) => const _PantryEntrySheet(),
    );
    if (changed == true && mounted) {
      await _load();
    }
  }

  Future<void> _openEditSheet(PantryEntry entry) async {
    final changed = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (_) => _PantryEntrySheet(entry: entry),
    );
    if (changed == true && mounted) {
      await _load();
    }
  }

  Future<void> _delete(PantryEntry entry) async {
    final confirmed = await showConfirmDialog(
      context,
      title: 'Remove ingredient',
      message: 'Remove ${entry.ingredientName} from your pantry?',
      confirmLabel: 'Remove',
      destructive: true,
    );
    if (!confirmed || !mounted) return;
    try {
      await ref.read(pantryServiceProvider).remove(entry.id);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('${entry.ingredientName} removed from pantry.')),
      );
      await _load();
    } catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text(friendlyError(error))));
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: BackAppBar(
        'My Pantry',
        actions: [
          IconButton(
            tooltip: 'Add ingredient',
            icon: const Icon(Icons.add),
            onPressed: _openAddSheet,
          ),
        ],
      ),
      body: SafeArea(
        child: Column(
          children: [
            Expanded(
              child: _isLoading && _entries.isEmpty
                  ? const LoadingView(message: 'Loading your pantry…')
                  : _errorMessage != null && _entries.isEmpty
                  ? FullErrorState(message: _errorMessage!, onRetry: _load)
                  : _entries.isEmpty
                  ? EmptyState(
                      icon: Icons.kitchen_outlined,
                      title: 'Your pantry is empty',
                      message:
                          'Add ingredients you usually have at home and we will match recipes against them.',
                      actionLabel: 'Add ingredient',
                      onAction: _openAddSheet,
                    )
                  : RefreshIndicator(
                      onRefresh: _load,
                      child: ListView(
                        padding: const EdgeInsets.fromLTRB(20, 16, 20, 20),
                        children: [
                          Text(
                            '${_entries.length} ${_entries.length == 1 ? 'ingredient' : 'ingredients'} in your pantry',
                            style: const TextStyle(color: AppTheme.muted),
                          ),
                          const SizedBox(height: 14),
                          ..._entries.map(_entryCard),
                          if (_errorMessage != null) ...[
                            const SizedBox(height: 12),
                            ErrorBanner(
                              message: _errorMessage!,
                              onRetry: _load,
                            ),
                          ],
                        ],
                      ),
                    ),
            ),
            if (_entries.isNotEmpty)
              Container(
                padding: const EdgeInsets.fromLTRB(20, 12, 20, 20),
                decoration: const BoxDecoration(
                  color: Colors.white,
                  border: Border(top: BorderSide(color: AppTheme.lightBorder)),
                ),
                child: SafeArea(
                  top: false,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      FilledButton.icon(
                        onPressed: () => context.push(
                          '/recipes/recommendations?source=pantry',
                        ),
                        icon: const Icon(Icons.restaurant_menu),
                        label: const Text('Find recipes with my pantry'),
                      ),
                      const SizedBox(height: 10),
                      OutlinedButton.icon(
                        onPressed: _openAddSheet,
                        icon: const Icon(Icons.add),
                        label: const Text('Add ingredient'),
                      ),
                    ],
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }

  Widget _entryCard(PantryEntry entry) {
    return Card(
      margin: const EdgeInsets.only(bottom: 10),
      child: Padding(
        padding: const EdgeInsets.fromLTRB(14, 10, 8, 10),
        child: Row(
          children: [
            IngredientThumb(name: entry.ingredientName),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    entry.ingredientName,
                    style: const TextStyle(
                      fontWeight: FontWeight.w600,
                      fontSize: 15,
                    ),
                  ),
                  const SizedBox(height: 3),
                  Text(
                    '${entry.quantityLabel} ${entry.unit}'.trim(),
                    style: const TextStyle(color: AppTheme.muted, fontSize: 13),
                  ),
                ],
              ),
            ),
            IconButton(
              tooltip: 'Edit',
              icon: const Icon(
                Icons.edit_outlined,
                color: AppTheme.forestGreen,
              ),
              onPressed: () => _openEditSheet(entry),
            ),
            IconButton(
              tooltip: 'Remove',
              icon: const Icon(Icons.delete_outline, color: AppTheme.chilliRed),
              onPressed: () => _delete(entry),
            ),
          ],
        ),
      ),
    );
  }
}

class _PantryEntrySheet extends ConsumerStatefulWidget {
  final PantryEntry? entry;

  const _PantryEntrySheet({this.entry});

  @override
  ConsumerState<_PantryEntrySheet> createState() => _PantryEntrySheetState();
}

class _PantryEntrySheetState extends ConsumerState<_PantryEntrySheet> {
  final _searchController = TextEditingController();
  final _quantityController = TextEditingController();
  Timer? _debounce;
  int _requestSeq = 0;
  Ingredient? _selected;
  List<Ingredient> _results = const [];
  bool _searching = false;
  bool _saving = false;
  String? _unit;
  String? _errorMessage;
  String? _quantityError;

  bool get _isEdit => widget.entry != null;

  @override
  void initState() {
    super.initState();
    _quantityController.text = widget.entry?.quantityLabel ?? '';
    _unit = widget.entry?.unit;
    if (!_isEdit) {
      _search('');
    }
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _searchController.dispose();
    _quantityController.dispose();
    super.dispose();
  }

  Future<void> _search(String query) async {
    final seq = ++_requestSeq;
    setState(() => _searching = true);
    try {
      final results = await ref
          .read(catalogServiceProvider)
          .fetchIngredients(
            page: 1,
            perPage: 12,
            search: query.trim().isEmpty ? null : query.trim(),
          );
      if (!mounted || seq != _requestSeq) return;
      setState(() {
        _results = results;
        _searching = false;
        _errorMessage = null;
      });
    } catch (error) {
      if (!mounted || seq != _requestSeq) return;
      setState(() {
        _searching = false;
        _errorMessage = friendlyError(error);
      });
    }
  }

  void _onSearchChanged(String value) {
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 300), () {
      if (mounted) _search(value);
    });
  }

  Future<void> _save() async {
    final quantityText = _quantityController.text;
    final quantityError = validateQuantity(quantityText);
    setState(() => _quantityError = quantityError);
    if (quantityError != null) return;
    if (_unit == null || _unit!.isEmpty) {
      setState(() => _errorMessage = 'Choose a unit.');
      return;
    }
    if (!_isEdit && _selected == null) {
      setState(
        () => _errorMessage = 'Choose an ingredient from the catalogue.',
      );
      return;
    }
    setState(() {
      _saving = true;
      _errorMessage = null;
    });
    try {
      final service = ref.read(pantryServiceProvider);
      if (_isEdit) {
        await service.update(
          entryId: widget.entry!.id,
          quantity: quantityText.trim(),
          unit: _unit!,
        );
      } else {
        await service.save(
          ingredientId: _selected!.id,
          quantity: quantityText.trim(),
          unit: _unit!,
        );
      }
      if (!mounted) return;
      Navigator.pop(context, true);
    } catch (error) {
      if (!mounted) return;
      setState(() => _errorMessage = friendlyError(error));
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final units = _unit != null && !kMeasurementUnits.contains(_unit)
        ? <String>[_unit!, ...kMeasurementUnits]
        : kMeasurementUnits;
    return SafeArea(
      child: Padding(
        padding: EdgeInsets.fromLTRB(
          20,
          8,
          20,
          20 + MediaQuery.viewInsetsOf(context).bottom,
        ),
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                _isEdit ? 'Edit pantry ingredient' : 'Add to pantry',
                style: AppTheme.displayStyle(22),
              ),
              const SizedBox(height: 16),
              if (_errorMessage != null) ...[
                ErrorBanner(message: _errorMessage!),
                const SizedBox(height: 14),
              ],
              if (!_isEdit) ...[
                TextField(
                  controller: _searchController,
                  onChanged: _onSearchChanged,
                  decoration: const InputDecoration(
                    labelText: 'Ingredient',
                    hintText: 'Search the catalogue',
                    prefixIcon: Icon(Icons.search),
                  ),
                ),
                const SizedBox(height: 10),
                if (_searching)
                  const Padding(
                    padding: EdgeInsets.symmetric(vertical: 12),
                    child: Center(child: CircularProgressIndicator()),
                  )
                else if (_results.isEmpty)
                  const Padding(
                    padding: EdgeInsets.symmetric(vertical: 12),
                    child: Text(
                      'No catalogue ingredients found.',
                      style: TextStyle(color: AppTheme.muted),
                    ),
                  )
                else
                  SizedBox(
                    height: 220,
                    child: ListView.builder(
                      itemCount: _results.length,
                      itemBuilder: (context, index) {
                        final ingredient = _results[index];
                        final selected = _selected?.id == ingredient.id;
                        return ListTile(
                          leading: IngredientThumb(
                            name: ingredient.canonicalName,
                            imageUrl: ingredient.imageUrl,
                            size: 40,
                          ),
                          title: Text(ingredient.canonicalName),
                          trailing: selected
                              ? const Icon(
                                  Icons.check_circle,
                                  color: AppTheme.forestGreen,
                                )
                              : const Icon(
                                  Icons.add_circle_outline,
                                  color: AppTheme.muted,
                                ),
                          selected: selected,
                          onTap: () => setState(() => _selected = ingredient),
                        );
                      },
                    ),
                  ),
                if (_selected != null) ...[
                  const SizedBox(height: 8),
                  Text(
                    'Selected: ${_selected!.canonicalName}',
                    style: const TextStyle(
                      color: AppTheme.forestGreen,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ],
                const SizedBox(height: 14),
              ] else ...[
                Row(
                  children: [
                    IngredientThumb(
                      name: widget.entry!.ingredientName,
                      size: 48,
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Text(
                        widget.entry!.ingredientName,
                        style: AppTheme.displayStyle(19),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
              ],
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    flex: 5,
                    child: TextField(
                      controller: _quantityController,
                      keyboardType: const TextInputType.numberWithOptions(
                        decimal: true,
                      ),
                      decoration: InputDecoration(
                        labelText: 'Quantity',
                        hintText: 'e.g. 500',
                        errorText: _quantityError,
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    flex: 4,
                    child: DropdownButtonFormField<String>(
                      initialValue: _unit,
                      decoration: const InputDecoration(labelText: 'Unit'),
                      items: units
                          .map(
                            (unit) => DropdownMenuItem(
                              value: unit,
                              child: Text(unit),
                            ),
                          )
                          .toList(),
                      onChanged: (value) => setState(() => _unit = value),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 20),
              RLButton(
                _saving
                    ? 'Saving…'
                    : (_isEdit ? 'Save changes' : 'Add ingredient'),
                loading: _saving,
                onPressed: _save,
              ),
              const SizedBox(height: 8),
              TextButton(
                onPressed: _saving ? null : () => Navigator.pop(context, false),
                child: const Text('Cancel'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
