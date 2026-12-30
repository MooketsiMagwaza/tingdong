# The speech engine is C++ and reaches into these classes by name.
-keep class com.k2fsa.sherpa.onnx.** { *; }

# ML Kit finds its parts by the names in the manifest and makes them with an empty constructor.
-keep class * implements com.google.firebase.components.ComponentRegistrar { <init>(); }
-keep class com.google.mlkit.nl.translate.** { *; }
-keep class com.google.mlkit.common.** { *; }
