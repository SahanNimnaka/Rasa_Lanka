import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:rasa_lanka/core/motion.dart';

void main() {
  test('cascadeIn wraps content but leaves empty spacers alone', () {
    final out = cascadeIn([
      const Text('a'),
      const SizedBox(height: 8),
      const Text('b'),
    ]);
    expect(out[0], isA<FadeSlideIn>());
    expect(out[1], isA<SizedBox>());
    expect((out[2] as FadeSlideIn).delay, const Duration(milliseconds: 60));
  });

  testWidgets('FadeSlideIn ends fully visible in place', (tester) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: FadeSlideIn(
          delay: Duration(milliseconds: 100),
          child: Text('hello'),
        ),
      ),
    );
    final opacity = find.ancestor(
      of: find.text('hello'),
      matching: find.byType(Opacity),
    );
    expect(tester.widget<Opacity>(opacity).opacity, 0);
    await tester.pumpAndSettle();
    expect(tester.widget<Opacity>(opacity).opacity, 1);
  });

  testWidgets('FadeSlideIn shows at once when motion is reduced', (
    tester,
  ) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: MediaQuery(
          data: MediaQueryData(disableAnimations: true),
          child: FadeSlideIn(child: Text('hello')),
        ),
      ),
    );
    final opacity = find.ancestor(
      of: find.text('hello'),
      matching: find.byType(Opacity),
    );
    expect(tester.widget<Opacity>(opacity).opacity, 1);
  });
}
