import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:rasa_lanka/main.dart';

void main() {
  testWidgets('splash shows RasaLanka branding', (tester) async {
    await tester.pumpWidget(const ProviderScope(child: RasaLankaApp()));
    await tester.pump();
    expect(find.text('RasaLanka', findRichText: true), findsOneWidget);
    expect(find.text('Splash'), findsNothing);
    await tester.pump(const Duration(milliseconds: 1600));
  });
}
